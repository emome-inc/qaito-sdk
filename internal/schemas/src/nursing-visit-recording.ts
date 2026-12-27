import { combineTranscriptionProgress, type TranscriptionProgress } from "./transcription-progress";
import { VITAL_INPUT_RANGES as R } from "./vitals";
import { z } from "zod";
import type { TranscriptEntry } from "./transcription";
export const NURSING_RECORDING_LIMITS = {
  maxBytes: 200 * 1024 * 1024,
  maxSeconds: 7200,
  retentionDays: 30,
  submittedDays: 7,
} as const;
export function isProvisionalRecordingDuration(r: {
  status: string;
  durationSec: number;
}): boolean {
  return (
    (r.status === "stored" || r.status === "transcribing") &&
    r.durationSec >= NURSING_RECORDING_LIMITS.maxSeconds
  );
}
export const nursingRecordingIdSchema = z
  .object({ id: z.string().uuid() })
  .strict();
export const nursingRecordingVisitSchema = z
  .object({ visitId: z.string().uuid(), memo: z.string().max(2000).optional() })
  .strict();
export const registerNursingVisitRecordingFromDriveSchema = z
  .object({
    userFileId: z.string().uuid(),
    visitId: z.string().uuid(),
    durationSec: z
      .number()
      .int()
      .positive()
      .max(NURSING_RECORDING_LIMITS.maxSeconds)
      .optional(),
    /**
     * 録り始めた時刻（ISO・時差つき）。画面で録ったときだけ渡す。止めた時刻は これ + 長さ。
     * 訪問の実績の入退室を録音から入れるのに使う（端末のファイルなど分からないときは省く）。
     */
    startedAt: z.string().datetime({ offset: true }).optional(),
    consent: z.literal(true),
  })
  .strict();
export type RegisterNursingVisitRecordingFromDriveInput = z.infer<
  typeof registerNursingVisitRecordingFromDriveSchema
>;
/** 録音の基盤の録音（自分が録った・録り終えた物）を、訪問看護の訪問の録音として登録する入力。長さ・録り始めは基盤の値を使う */
export const registerNursingVisitRecordingFromRecordingSchema = z
  .object({ recordingId: z.string().uuid(), visitId: z.string().uuid(), consent: z.literal(true) })
  .strict();
export type RegisterNursingVisitRecordingFromRecordingInput = z.infer<typeof registerNursingVisitRecordingFromRecordingSchema>;
/** 録音の一覧の絞り込み（訪問・利用者・事業所）。訪問か利用者のどちらかで引く画面が多いが、どれも任意 */
export const listNursingVisitRecordingsQuerySchema = z
  .object({
    visitId: z.string().uuid().optional(),
    clientId: z.string().uuid().optional(),
    facilityId: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict();
export type ListNursingVisitRecordingsQuery = z.infer<
  typeof listNursingVisitRecordingsQuerySchema
>;
const evidence = z.array(z.number().int().nonnegative()).max(100);
export const nursingRecordingFieldSchema = z
  .object({ text: z.string().max(700), evidence })
  .strict();
const numeric = (min: number, max: number, integer = true) => {
  const value = z.number().min(min).max(max);
  return z.object({ value: integer ? value.int() : value, evidence }).strict();
};
export const nursingRecordingVitalSchemas = {
  bodyTemperature: numeric(R.tempCelsius.min, R.tempCelsius.max, false),
  systolicBp: numeric(R.bpSystolic.min, R.bpSystolic.max),
  diastolicBp: numeric(R.bpDiastolic.min, R.bpDiastolic.max),
  pulse: numeric(R.pulse.min, R.pulse.max),
  respirationRate: numeric(R.respiratoryRate.min, R.respiratoryRate.max),
  spo2: numeric(R.spo2.min, R.spo2.max),
  weight: numeric(R.weightKg.min, R.weightKg.max, false),
  bloodGlucose: numeric(R.bloodGlucose.min, R.bloodGlucose.max),
};
export const nursingVisitRecordingDraftSchema = z
  .object({
    soap: z
      .object({
        s: nursingRecordingFieldSchema,
        o: nursingRecordingFieldSchema,
        a: nursingRecordingFieldSchema,
        p: nursingRecordingFieldSchema,
      })
      .strict(),
    care: z
      .object({
        dailyLiving: nursingRecordingFieldSchema,
        excretion: nursingRecordingFieldSchema,
        treatment: nursingRecordingFieldSchema,
        rehab: nursingRecordingFieldSchema,
        guidance: nursingRecordingFieldSchema,
        management: nursingRecordingFieldSchema,
      })
      .strict(),
    structured: z.object({ other: nursingRecordingFieldSchema.optional() }).strict().optional(),
    comment: nursingRecordingFieldSchema,
    vitals: z
      .object(
        Object.fromEntries(
          Object.entries(nursingRecordingVitalSchemas).map(([k, v]) => [
            k,
            v.optional(),
          ]),
        ) as {
          [K in keyof typeof nursingRecordingVitalSchemas]: z.ZodOptional<
            (typeof nursingRecordingVitalSchemas)[K]
          >;
        },
      )
      .strict(),
    recordingIds: z.array(z.string().uuid()).optional(),
    generatedAt: z.string().datetime().optional(),
    evidenceEntries: z
      .array(
        z.object({
          speaker: z.string().nullable(),
          text: z.string(),
          startSec: z.number().nullable(),
          endSec: z.number().nullable(),
        }),
      )
      .optional(),
    uncertain: z
      .array(
        z
          .object({ field: z.string().max(100), reason: z.string().max(300) })
          .strict(),
      )
      .max(100),
  })
  .strict();
export type NursingVisitRecordingDraft = z.infer<
  typeof nursingVisitRecordingDraftSchema
>;
/**
 * 録音の音声がどこにあるか。`drive` はマイドライブのファイルを指す行、`legacy` は訪問看護のバケットに
 * 直接置いた行（ドライブから登録する前に作った行）。`state` はドライブのファイルの今の状態
 * （`legacy` は常に `available`）。`fileId` は録った本人にだけ返すドライブのファイルの ID で、
 * 再生はドライブの口（本人の行だけ読める）で行う。本人以外・`legacy` は null（再生できない）。
 * `recording` は録音の基盤の録音を指す行。`recordingId` が基盤の録音の ID で、再生も文字も基盤が持つ（`fileId` は常に null）。
 */
export type NursingVisitRecordingSource = {
  kind: "drive" | "legacy" | "recording";
  state: "available" | "trashed" | "deleted";
  fileId: string | null;
  recordingId?: string;
};
export type NursingVisitRecording = {
  progress?: TranscriptionProgress | null;
  sequence?: number;
  draftStale?: boolean;
  totalDurationSec?: number;
  remainingDurationSec?: number;
  uploaderName?: string | null;
  uploadedByMe?: boolean;
  deletion?: { allowed: true } | { allowed: false; reason: "record_already_submitted" | "recording_not_owner" | "permission" };
  id: string;
  visitId: string;
  clientId: string;
  clientName: string | null;
  /** 訪問日（YYYY-MM-DD）。職員が `schedule:read` を持つときだけ埋まる */
  serviceDate: string | null;
  source: NursingVisitRecordingSource;
  contentType: string;
  sizeBytes: number;
  durationSec: number;
  status:
    | "awaiting_upload"
    | "stored"
    | "transcribing"
    | "drafting"
    | "done"
    | "failed";
  failureReason: string | null;
  /** 保持期間内の文字起こしがあり、下書きの材料にできるか。基盤の録音を読めない資格（API キー等）では項目なし（分からない） */
  hasTranscript?: boolean;
  draft: NursingVisitRecordingDraft | null;
  createdAt: string;
  updatedAt: string;
  purgedAt: string | null;
};
/**
 * 訪問の録音をまとめた進み。Web とモバイルの画面が同じ関数を使う。進みの分からない録音が混ざるときは、
 * 一部だけの合計を 100% に見せないよう null を返す（1 本だけで文字起こし待ちなら「準備中」）。
 */
export function visitRecordingProgress(recordings: readonly NursingVisitRecording[]): TranscriptionProgress | null {
  const live = recordings.filter(r => !r.purgedAt && r.status !== "awaiting_upload" && r.status !== "failed");
  if (!live.length) return null;
  if (live.some(r => r.status !== "done" && !r.progress)) {
    const r = live[0]!;
    if (live.length === 1 && r.status === "stored") {
      return { generation: r.id, stage: "preparing", completedChunks: 0, totalChunks: 0,
        stageStartedAt: r.createdAt, estimatedStageMs: 30_000 };
    }
    return null;
  }
  return combineTranscriptionProgress(live.map(r => r.progress ?? {
    generation: r.id, stage: "done", completedChunks: 1, totalChunks: 1,
    stageStartedAt: r.updatedAt, estimatedStageMs: 30_000,
  }));
}
/** ドライブからの登録の結果。同じファイル・同じ訪問の再登録は既存の行を返す（`created: false`） */
export type NursingVisitRecordingRegistration = {
  id: string;
  visitId: string;
  status: NursingVisitRecording["status"];
  created: boolean;
};
export type NursingVisitRecordings = {
  /** visitId で絞った場合の訪問単位の下書き。録音削除後も保持する。 */
  visitDraft?: { recordingId: string; key: string; draft: NursingVisitRecordingDraft } | null;
  draftStale?: boolean;
  totalDurationSec?: number;
  remainingDurationSec?: number;
  recordings: NursingVisitRecording[];
  total: number;
};
export type NursingRecordingTranscript = {
  entries: TranscriptEntry[];
};
