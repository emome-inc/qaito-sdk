import type { ParallelTranscriptionKind, ParallelTranscriptionPort } from "./transcription-progress";

/**
 * 発言 1 件。Transcribe の出力・外部の会議サービスの文字起こし（会議モジュールのパーサが写す）を、同じ形にそろえる。
 * `speaker` は表示の名前（Transcribe なら「話者1」、会議なら参加者名）。話者を分けていなければ null。
 * 時刻は録音の頭からの秒。分からなければ null。
 */
export type TranscriptEntry = {
  readonly speaker: string | null;
  readonly text: string;
  readonly startSec: number | null;
  readonly endSec: number | null;
};

export const TRANSCRIPTION_JOB_KINDS = {
  driveAudio: { jobPrefix: "qaito-drive-audio-", outputPrefix: "drive-transcripts/", maxSpeakers: 5 },
  /** アセスメントの面談の録音。話者分離（最大 5 人） */
  assessmentRecording: {
    jobPrefix: "qaito-assessment-recording-",
    outputPrefix: "assessment-transcripts/",
    maxSpeakers: 5,
  },
  /** 受電の録音（phone）。話者は分けない（要約・検索に平文で使う） */
  phoneCall: {
    jobPrefix: "qaito-phone-call-",
    outputPrefix: "phone-transcripts/",
    maxSpeakers: null,
  },
  nursingVisitRecording: { jobPrefix: "qaito-nursing-visit-recording-", outputPrefix: "nursing-visit-transcripts/", maxSpeakers: 4 },
  meetingRecording: {
    jobPrefix: "qaito-meeting-recording-",
    outputPrefix: "meeting-transcripts/",
    maxSpeakers: 10,
  },
  recording: { jobPrefix: "qaito-recording-", outputPrefix: "transcripts/", maxSpeakers: 10 },
} as const satisfies Record<string, { jobPrefix: string; outputPrefix: string; maxSpeakers: number | null }>;

export type TranscriptionJobKind = keyof typeof TRANSCRIPTION_JOB_KINDS;

/** ジョブ名（決定的。対象の id は UUID で全体で一意）。DB に列を足さずに「この対象のジョブ」を引ける */
export function transcriptionJobName(kind: TranscriptionJobKind, targetId: string): string {
  return `${TRANSCRIPTION_JOB_KINDS[kind].jobPrefix}${targetId}`;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** 種類 `recording` の版の印（分割の Lambda に渡す `generation` と同じ形）。`generation` は表の 1 からの番号 */
export function recordingGenerationId(recordingId: string, generation: number): string {
  return `${recordingId}:g${generation}`;
}

/** 種類 `recording` の 1 つの版の元の結果を置くフォルダ（末尾は `/`）。録音のバケットの中 */
export function recordingTranscriptPrefix(organizationId: string, generationId: string): string {
  const m = new RegExp(`^(${UUID}):g([1-9][0-9]*)$`, "i").exec(generationId);
  if (!m) throw new Error("invalid_recording_generation");
  return `${TRANSCRIPTION_JOB_KINDS.recording.outputPrefix}${organizationId}/${m[1]}/${m[2]}/`;
}

/**
 * 出力 JSON のキー（組織の配下。バケットは port の `outputBucket`）。
 * `generationId`（`recordingGenerationId`）は種類 `recording` だけが使い、無ければ例外にする（版の違う結果を混ぜない）。
 */
export function transcriptionOutputKey(kind: TranscriptionJobKind, organizationId: string, targetId: string, generationId?: string): string {
  if (kind === "recording") return `${recordingTranscriptPrefix(organizationId, generationId ?? "")}${targetId}.json`;
  return `${TRANSCRIPTION_JOB_KINDS[kind].outputPrefix}${organizationId}/${targetId}.json`;
}

/** 出力キーがその種類の形か（消す・読む前に確かめる。リクエスト由来の文字列で他の種類のキーに触らない） */
export function isTranscriptionOutputKey(kind: TranscriptionJobKind, key: string): boolean {
  const prefix = TRANSCRIPTION_JOB_KINDS[kind].outputPrefix.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const version = kind === "recording" ? `${UUID}/[1-9][0-9]*/` : "";
  return new RegExp(`^${prefix}${UUID}/${version}${UUID}\\.json$`, "i").test(key);
}

/**
 * StartTranscriptionJob の入力。**フィールドの名前は AWS の API と同じ**にしてあり、ホストはそのままコマンドに渡す
 * （AWS の型はここに持ち込まない）。
 */
export type TranscriptionJobInput = {
  readonly TranscriptionJobName: string;
  readonly LanguageCode: "ja-JP";
  readonly MediaFormat?: "mp3" | "mp4" | "wav" | "flac" | "ogg" | "webm" | "amr";
  readonly Media: { readonly MediaFileUri: string };
  readonly OutputBucketName: string;
  readonly OutputKey: string;
  readonly OutputEncryptionKMSKeyId: string;
  readonly Settings?: {
    readonly ShowSpeakerLabels?: true;
    readonly MaxSpeakerLabels?: number;
    /** カスタム語彙の名前。入力を組み立てる側は書かない（ジョブの port の `start` が全部の種類に付ける） */
    readonly VocabularyName?: string;
  };
};

/**
 * 1 件のジョブ入力。**録音の場所と出力の場所はサーバが決める**（入力から組み立てない）。
 * 話者分離は種類の `maxSpeakers` で決まる（null なら分けない）。
 */
export function buildTranscriptionJobInput(
  target: {
    readonly kind: TranscriptionJobKind;
    readonly organizationId: string;
    readonly targetId: string;
    readonly mediaBucket: string;
    readonly mediaKey: string;
    readonly mediaFormat?: TranscriptionJobInput["MediaFormat"];
    /** 種類 `recording` だけ（必須）。`recordingGenerationId` の値 */
    readonly generationId?: string;
  },
  where: { readonly outputBucket: string; readonly outputKmsKeyArn: string },
): TranscriptionJobInput {
  const maxSpeakers: number | null = TRANSCRIPTION_JOB_KINDS[target.kind].maxSpeakers;
  return {
    TranscriptionJobName: transcriptionJobName(target.kind, target.targetId),
    LanguageCode: "ja-JP",
    ...(target.mediaFormat ? { MediaFormat: target.mediaFormat } : {}),
    Media: { MediaFileUri: `s3://${target.mediaBucket}/${target.mediaKey}` },
    OutputBucketName: where.outputBucket,
    OutputKey: transcriptionOutputKey(target.kind, target.organizationId, target.targetId, target.generationId),
    OutputEncryptionKMSKeyId: where.outputKmsKeyArn,
    ...(maxSpeakers !== null ? { Settings: { ShowSpeakerLabels: true as const, MaxSpeakerLabels: maxSpeakers } } : {}),
  };
}

/** ジョブの状態（AWS の 4 値 + 見つからない） */
export type TranscriptionJobState =
  | { readonly status: "QUEUED" | "IN_PROGRESS" }
  /** `vocabularyName` は、そのジョブが実際に使った語彙（使わなければ無い） */
  | { readonly status: "COMPLETED"; readonly vocabularyName?: string }
  | { readonly status: "FAILED" }
  | { readonly status: "NOT_FOUND" };

/**
 * Transcribe のジョブ操作（**失敗は例外**）。`start` は同じ名前のジョブが既にあれば成功扱い（at-least-once で 2 度来る）。
 * `get` は見つからなければ `NOT_FOUND`、`remove` は無ければ何もしない。実体は `@qaito/platform/voice/pure` が作る。
 */
export type TranscriptionJobPort = {
  start(input: TranscriptionJobInput): Promise<void>;
  get(jobName: string): Promise<TranscriptionJobState>;
  remove(jobName: string): Promise<void>;
};

/**
 * 文字起こしの手順が使う外部 I/O 一式（どのモジュールでも同じ形）。モジュールは録音の置き場（バケット）を
 * 自分で足して使う（assessment の `RecordingTranscriptionPorts` = これ + `recordingsBucket`）。
 */
export type BatchTranscriptionPorts = {
  readonly parallel?: ParallelTranscriptionPort;
  readonly wakeRecording?: (kind: ParallelTranscriptionKind) => Promise<void>;
  readonly jobs: TranscriptionJobPort;
  /** 出力 JSON の取り出し（S3）。無ければ null */
  readonly readObject: (bucket: string, key: string) => Promise<Uint8Array | null>;
  readonly deleteObject: (bucket: string, key: string) => Promise<void>;
  /** 出力 JSON と、分割の Lambda が置く区間の音のバケット */
  readonly outputBucket: string;
  readonly outputKmsKeyArn: string;
};

/**
 * 「ジョブが無い」の判定。GetTranscriptionJob は `NotFoundException` のほか、
 * `BadRequestException: The requested job couldn't be found` を返すことがある。
 */
export function isTranscriptionJobNotFound(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.name === "NotFoundException") return true;
  return err.name === "BadRequestException" && /couldn't be found|not found/i.test(err.message);
}

/** StartTranscriptionJob の「同じ名前のジョブがある」 */
export function isTranscriptionJobConflict(err: unknown): boolean {
  return err instanceof Error && (err.name === "ConflictException" || /already exists/i.test(err.message));
}

/**
 * カスタム語彙が理由で断られたか（語彙が無い・`READY` でない・言語が違う・語彙を使う許可が無い）。
 * 専用の例外の型は無いので、入力と権限の誤りのうち、文に語彙が出てくるものだけを当てる。
 */
export function isTranscriptionVocabularyRejected(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return ["BadRequestException", "NotFoundException", "AccessDeniedException"].includes(err.name) && /vocabular(y|ies)/i.test(err.message);
}

/** Transcribe の出力 JSON のうち、使う部分だけ */
export type TranscribeOutput = {
  results?: {
    transcripts?: Array<{ transcript?: unknown }>;
    items?: Array<{
      type?: string;
      speaker_label?: string;
      start_time?: string;
      end_time?: string;
      alternatives?: Array<{ content?: string }>;
    }>;
  };
};

/** `spk_0` → `話者1`（画面は `^話者\d+: ` で話者を色分けする） */
export function speakerDisplayName(label: string): string {
  const m = /^spk_(\d+)$/.exec(label);
  return m ? `話者${Number(m[1]) + 1}` : label;
}

/** 話者の分からない発言の表示名 */
export const UNKNOWN_SPEAKER = "話者?";

const sec = (v: unknown): number | null => {
  if (typeof v !== "string" || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** 文ごとに切るとき、句点が無くてもここまで黙ったら行を変える（秒）。短い言いよどみでは切らない */
export const SENTENCE_PAUSE_SEC = 1.5;
const SENTENCE_END = /[。．？！?!]$/;

/**
 * Transcribe の出力を発言の配列にする。話者ラベルがあれば話者が変わるところで区切り、無ければ全文を 1 件にする。
 * ja-JP は分かち書きしないので単語を空白なしで連結する。句読点は直前の発言に付ける。
 * `sentences` なら、同じ話者の中でも句点と長い間で行を変える（押した所から再生できる細かさ）。話者ラベルが無くても切る。
 * 形が読めないときは `null`（呼び出し側が失敗にする）。
 */
export function parseTranscribeOutput(output: unknown, options: { readonly sentences?: boolean } = {}): TranscriptEntry[] | null {
  if (typeof output !== "object" || output === null) return null;
  const results = (output as TranscribeOutput).results;
  if (!results || typeof results !== "object") return null;

  const items = Array.isArray(results.items) ? results.items : [];
  const hasSpeakers = items.some((i) => typeof i.speaker_label === "string");
  if (!hasSpeakers && !(options.sentences && items.length > 0)) {
    const transcripts = Array.isArray(results.transcripts) ? results.transcripts : [];
    const text = transcripts
      .map((t) => (typeof t.transcript === "string" ? t.transcript : ""))
      .join("")
      .trim();
    const times = items.filter((i) => i.type !== "punctuation");
    return text === ""
      ? []
      : [{ speaker: null, text, startSec: sec(times[0]?.start_time), endSec: sec(times[times.length - 1]?.end_time) }];
  }

  const out: TranscriptEntry[] = [];
  let current = "";
  let line = "";
  let start: number | null = null;
  let end: number | null = null;
  let ended = false;
  const flush = () => {
    const text = line.trim();
    if (text) out.push({ speaker: !hasSpeakers ? null : current ? speakerDisplayName(current) : UNKNOWN_SPEAKER, text, startSec: start, endSec: end });
    line = "";
    start = null;
    end = null;
  };
  for (const item of items) {
    const content = item.alternatives?.[0]?.content ?? "";
    const speaker = item.speaker_label;
    if (item.type !== "punctuation" && speaker && speaker !== current) {
      flush();
      current = speaker;
    } else if (options.sentences && item.type !== "punctuation") {
      const from = sec(item.start_time);
      if (ended || (from !== null && end !== null && from - end >= SENTENCE_PAUSE_SEC)) flush();
    }
    ended = item.type === "punctuation" && (ended || SENTENCE_END.test(content));
    if (item.type !== "punctuation") {
      start ??= sec(item.start_time);
      end = sec(item.end_time) ?? end;
    }
    line += content;
  }
  flush();
  return out;
}

/** 同期 API（TranscribeAudio）の応答のうち、使う部分だけ */
type SyncTranscribeResponse = {
  TranscriptResponse?: {
    Results?: {
      Transcript?: unknown;
      Items?: Array<{ Content?: string; StartTime?: number; EndTime?: number; SpeakerLabel?: string }>;
    };
  };
};

export function syncResponseToTranscribeOutput(response: unknown): TranscribeOutput | null {
  if (typeof response !== "object" || response === null) return null;
  const results = (response as SyncTranscribeResponse).TranscriptResponse?.Results;
  if (!results || typeof results.Transcript !== "string") return null;
  const items = Array.isArray(results.Items) ? results.Items : [];
  return {
    results: {
      transcripts: [{ transcript: items.length ? items.map((i) => i.Content ?? "").join("") : results.Transcript }],
      items: items.map((i) => ({
        type: /^\p{P}+$/u.test(i.Content ?? "") ? "punctuation" : "pronunciation",
        ...(typeof i.SpeakerLabel === "string" ? { speaker_label: i.SpeakerLabel } : {}),
        ...(typeof i.StartTime === "number" ? { start_time: String(i.StartTime) } : {}),
        ...(typeof i.EndTime === "number" ? { end_time: String(i.EndTime) } : {}),
        alternatives: [{ content: i.Content ?? "" }],
      })),
    },
  };
}

export function roundTranscriptTimes(entries: readonly TranscriptEntry[]): TranscriptEntry[] {
  const ms = (seconds: number | null) => (seconds == null ? null : Math.round(seconds * 1000) / 1000);
  return entries.map((e) => ({ ...e, startSec: ms(e.startSec), endSec: ms(e.endSec) }));
}

/** 処理した音声の秒数（最後の発言の終わり。計量に使う）。分からなければ null */
export function transcriptDurationSec(entries: readonly TranscriptEntry[]): number | null {
  let max: number | null = null;
  for (const e of entries) if (e.endSec !== null && (max === null || e.endSec > max)) max = e.endSec;
  return max;
}

/** 「話者N: 発言」の行（話者の無い発言は本文だけ）。同じ話者の続く発言はまとめない（区切りは発言の配列のまま） */
export function formatTranscriptWithSpeakers(entries: readonly TranscriptEntry[]): string {
  return entries.map((e) => (e.speaker ? `${e.speaker}: ${e.text}` : e.text)).join("\n");
}

/** 同じ話者の続く行を 1 つにまとめる（文ごとに切った行を、AI に渡す本文・検索の本文にするとき） */
export function mergeSpeakerTurns(entries: readonly TranscriptEntry[]): TranscriptEntry[] {
  const out: TranscriptEntry[] = [];
  for (const e of entries) {
    const last = out.at(-1);
    if (last && last.speaker === e.speaker) out[out.length - 1] = { ...last, text: last.text + e.text, endSec: e.endSec ?? last.endSec };
    else out.push(e);
  }
  return out;
}

/** 本文だけを空白なしで連結する（電話の要約・検索に使う平文） */
export function formatTranscriptPlain(entries: readonly TranscriptEntry[]): string {
  return entries
    .map((e) => e.text)
    .join("")
    .trim();
}

/**
 * Transcribe の出力をそのまま文字列に整える。話者ラベルがあれば「話者N: 発言」の行、無ければ全文 1 行。
 * 形が読めないときは `null`。
 */
export function formatTranscribeOutput(output: unknown): string | null {
  const entries = parseTranscribeOutput(output);
  if (entries === null) return null;
  return entries.some((e) => e.speaker !== null) ? formatTranscriptWithSpeakers(entries) : formatTranscriptPlain(entries);
}
