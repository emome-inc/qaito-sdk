import { z } from "zod";
import { parseTranscribeOutput, roundTranscriptTimes, type TranscriptEntry, type TranscriptionJobKind } from "./transcription";

/** Public projection: never expose S3 keys, job names or provider errors. */
export const transcriptionProgressSchema = z.object({
  generation: z.string(),
  percent: z.number().int().min(0).max(100).optional(),
  stage: z.enum(["preparing", "transcribing", "summarizing", "done"]),
  completedChunks: z.number().int().min(0).max(12),
  totalChunks: z.number().int().min(0).max(12),
  stageStartedAt: z.string().datetime(),
  estimatedStageMs: z.number().int().positive(),
});
export type TranscriptionProgress = z.infer<typeof transcriptionProgressSchema>;
export type RecordingChunk = {
  index: number;
  startSec: number;
  endSec: number;
  /** Non-overlapping ownership window, used to discard overlapping words. */
  fromSec: number;
  toSec: number;
};
export type TranscriptionChunkState = RecordingChunk & {
  mediaKey: string;
  targetId: string;
  attempt: number;
  status: "pending" | "running" | "completed" | "failed";
  retryAt?: string;
  transientAttempts?: number;
  /** この区間を起こしたジョブが実際に使った語彙（使わなければ無い） */
  vocabularyName?: string;
};
export type TranscriptionState = TranscriptionProgress & {
  /** A summary-only regeneration keeps original chunk identities. */
  runId?: string;
  requestedAt?: string;
  timings?: { waitMs?: number; splitMs?: number; transcribeMs?: number; llmMs?: number; totalMs?: number };
  generation: string;
  durationSec: number;
  chunks: TranscriptionChunkState[];
};
export function publicTranscriptionProgress(state: TranscriptionState | null | undefined): TranscriptionProgress | null {
  if (!state) return null;
  return transcriptionProgressSchema.parse({ ...state, generation: state.runId ?? state.generation, percent: transcriptionPercent(state) });
}
export function transcriptionPercent(progress: TranscriptionProgress, now = Date.now()): number {
  switch (progress.stage) {
    case "preparing": return progress.totalChunks > 0 ? 10 : now - Date.parse(progress.stageStartedAt) > 2_000 ? 5 : 2;
    case "transcribing": return 10 + Math.floor(70 * Math.min(progress.completedChunks, progress.totalChunks) / Math.max(1, progress.totalChunks));
    case "summarizing": return 80 + Math.floor(18 * Math.min(1, Math.max(0, now - Date.parse(progress.stageStartedAt)) / progress.estimatedStageMs));
    case "done": return 100;
  }
}

/** Silence timestamps are midpoints in source seconds. A hard cut overlaps by 3 seconds. */
export function planRecordingChunks(durationSec: number, silences: readonly number[] = []): RecordingChunk[] {
  if (!Number.isFinite(durationSec) || durationSec <= 0 || durationSec > 14_400) throw new Error("invalid_recording_duration");
  const count = Math.min(12, Math.ceil(durationSec / 300));
  const boundaries = [0];
  const hardCuts = new Set<number>();
  for (let i = 1; i < count; i++) {
    const target = durationSec * i / count;
    const silence = silences.filter(s => Number.isFinite(s) && Math.abs(s - target) <= 15)
      .sort((a, b) => Math.abs(a - target) - Math.abs(b - target) || a - b)[0];
    boundaries.push(silence ?? target);
    if (silence === undefined) hardCuts.add(i);
  }
  boundaries.push(durationSec);
  return Array.from({ length: count }, (_, index) => ({
    index, fromSec: boundaries[index]!, toSec: boundaries[index + 1]!,
    startSec: Math.max(0, boundaries[index]! - (hardCuts.has(index) ? 1.5 : 0)),
    endSec: Math.min(durationSec, boundaries[index + 1]! + (hardCuts.has(index + 1) ? 1.5 : 0)),
  }));
}

/** Trim on word timestamps BEFORE grouping utterances, then offset to the original recording. `sentences` = one entry per sentence. */
export function mergeRecordingChunks(chunks: readonly { chunk: RecordingChunk; output: unknown }[], options: { readonly sentences?: boolean } = {}): TranscriptEntry[] {
  const entries: TranscriptEntry[] = [];
  for (const { chunk, output } of [...chunks].sort((a, b) => a.chunk.index - b.chunk.index)) {
    if (!output || typeof output !== "object") throw new Error("invalid_transcript");
    const results = (output as { results?: { items?: Record<string, unknown>[] } }).results;
    if (!Array.isArray(results?.items)) throw new Error("invalid_transcript_items");
    let keep = false;
    const items = results.items.filter(item => {
      if (item.type === "punctuation") return keep;
      const start = Number(item.start_time), end = Number(item.end_time);
      if (!Number.isFinite(start) || !Number.isFinite(end)) throw new Error("invalid_transcript_time");
      const middle = (start + end) / 2 + chunk.startSec;
      keep = middle >= chunk.fromSec && middle < chunk.toSec;
      return keep;
    });
    const text = items.map(i => (i.alternatives as { content?: string }[] | undefined)?.[0]?.content ?? "").join("");
    const parsed = parseTranscribeOutput({ results: { items, transcripts: [{ transcript: text }] } }, options);
    if (!parsed) throw new Error("invalid_transcript");
    for (const entry of parsed) entries.push({ ...entry,
      speaker: entry.speaker?.replace(/^話者(\d+)$/, (_, n: string) => `話者${chunk.index * 10 + Number(n)}`) ?? null,
      startSec: entry.startSec === null ? null : entry.startSec + chunk.startSec,
      endSec: entry.endSec === null ? null : entry.endSec + chunk.startSec,
    });
  }
  return roundTranscriptTimes(entries);
}

export const PARALLEL_TRANSCRIPTION_ADVANCE_JOBS = {
  driveAudio: "storage.advance-transcripts",
  nursingVisitRecording: "clinical-record.advance-visit-recordings",
  recording: "recording.advance-transcripts",
} as const satisfies Partial<Record<TranscriptionJobKind, string>>;
export type ParallelTranscriptionKind = keyof typeof PARALLEL_TRANSCRIPTION_ADVANCE_JOBS;
export type TranscriptionAdvanceJob = (typeof PARALLEL_TRANSCRIPTION_ADVANCE_JOBS)[ParallelTranscriptionKind];

const TOO_LONG_ERROR_TYPE = "RecordingTooLong";

/** 分割の Lambda の失敗の応答 → 例外。応答の文は載せない。種類の分からない応答（前の版の Lambda・時間切れ）は、ただの失敗にする */
export function recordingPrepareError(payload: Uint8Array | undefined): Error {
  const error = new Error("recording_prepare_failed");
  try {
    const body = JSON.parse(new TextDecoder().decode(payload)) as { errorType?: unknown } | null;
    if (body?.errorType === TOO_LONG_ERROR_TYPE) error.name = TOO_LONG_ERROR_TYPE;
  } catch {
  }
  return error;
}

/** やり直しても直らない「長すぎる」か */
export const isRecordingTooLong = (err: unknown): boolean => err instanceof Error && err.name === TOO_LONG_ERROR_TYPE;

export type ParallelTranscriptionPort = {
  prepare(input: { kind: ParallelTranscriptionKind; organizationId: string; generation: string; mediaBucket: string; mediaKey: string }): Promise<TranscriptionState>;
  advance(kind: ParallelTranscriptionKind, organizationId: string, state: TranscriptionState): Promise<{ state: TranscriptionState; entries?: TranscriptEntry[]; failed: boolean }>;
  /** Only after merged transcript has been durably saved. */
  cleanup(kind: ParallelTranscriptionKind, organizationId: string, state: TranscriptionState): Promise<void>;
};

export function preparingTranscription(generation: string): TranscriptionState {
  return { generation, stage: "preparing", stageStartedAt: new Date().toISOString(), estimatedStageMs: 30_000,
    completedChunks: 0, totalChunks: 0, chunks: [], durationSec: 0 };
}

export function completeTranscription(state: TranscriptionState, now = Date.now()): TranscriptionState {
  return { ...state, stage: "done", timings: { ...state.timings,
    llmMs: Math.max(0, now - Date.parse(state.stageStartedAt)),
    totalMs: Math.max(0, now - Date.parse(state.requestedAt ?? state.stageStartedAt)),
  } };
}

/** Combine a visit's recordings without treating an individual completed recording as a completed draft. */
export function combineTranscriptionProgress(states: readonly TranscriptionProgress[]): TranscriptionProgress | null {
  if (!states.length) return null;
  const totalChunks = states.reduce((sum, state) => sum + state.totalChunks, 0);
  const stage = states.every(s => s.stage === "done") ? "done"
    : states.some(s => s.stage === "preparing" || s.stage === "transcribing") ? (totalChunks ? "transcribing" : "preparing")
    : "summarizing";
  return { generation: states.map(s => s.generation).sort().join("/"), stage, totalChunks,
    completedChunks: states.reduce((sum, state) => sum + state.completedChunks, 0),
    stageStartedAt: new Date(Math.max(...states.map(s => Date.parse(s.stageStartedAt)))).toISOString(),
    estimatedStageMs: Math.max(...states.map(s => s.estimatedStageMs)),
  };
}
