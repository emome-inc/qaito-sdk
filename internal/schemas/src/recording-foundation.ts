import { z } from "zod";
import { normalizeRecordingContentType, RECORDING_FORMATS, type RecordingContentType } from "./recording";
import { userFileSummarySchema } from "./storage";
import { transcriptionProgressSchema } from "./transcription-progress";

/**
 * 指し先のある入口（業務アプリ）。基盤は業務の表を知らず、値は文字列だけを持つ。
 * `readScope` は、録った本人以外が読むのに要る scope（サーバーが行に写す。入力では受けない）。
 */
export const RECORDING_BUSINESS_SOURCES = {
  nursing: { targetKind: "nursing.visit", readScope: "nursing:read", writeScope: "nursing:write", moduleSlug: "nursing" },
  "service-conference": {
    targetKind: "care-record.service-conference",
    readScope: "care-record:read",
    writeScope: "care-record:write",
    moduleSlug: "care-record",
  },
  assessment: { targetKind: "assessment.client", readScope: "assessment:read", writeScope: "assessment:write", moduleSlug: "assessment" },
} as const;
export type RecordingBusinessSource = keyof typeof RECORDING_BUSINESS_SOURCES;
export type RecordingTargetKind = (typeof RECORDING_BUSINESS_SOURCES)[RecordingBusinessSource]["targetKind"];

/** `record` = Record で録った物、`upload` = 端末のファイルの取り込み。REST の作成の口が作れるのはこの 2 つだけ */
export const RECORDING_SOURCES = ["record", "upload", "nursing", "service-conference", "assessment"] as const;
export const recordingSourceSchema = z.enum(RECORDING_SOURCES);
export type RecordingSource = z.infer<typeof recordingSourceSchema>;

export const RECORDING_TARGET_KINDS = ["nursing.visit", "care-record.service-conference", "assessment.client"] as const satisfies readonly RecordingTargetKind[];
export const recordingTargetKindSchema = z.enum(RECORDING_TARGET_KINDS);

/** 共有の段（狭い順） */
export const RECORDING_SHARE_LEVELS = ["private", "facility", "org"] as const;
export const recordingShareLevelSchema = z.enum(RECORDING_SHARE_LEVELS);
export type RecordingShareLevel = z.infer<typeof recordingShareLevelSchema>;

export const recordingShareFloorSchema = z.enum(["private", "facility"]);
export type RecordingShareFloor = z.infer<typeof recordingShareFloorSchema>;

/**
 * - `waiting_start` … 業務の画面が作り、録音の窓で「録音を始める」を待っている（音はまだ無い）
 * - `recording` → `assembling` → `ready`（まとめられなければ `assemble_failed`。区切りは残る）
 * - `pending_upload` … ファイルの取り込みの確定待ち
 * - `purge_requested` → `purged` … 管理者の依頼か保持の決まりで消す（行は墓標として残る）
 */
export const RECORDING_STATUSES = [
  "waiting_start",
  "recording",
  "assembling",
  "assemble_failed",
  "pending_upload",
  "ready",
  "purge_requested",
  "purged",
] as const;
export const recordingStatusSchema = z.enum(RECORDING_STATUSES);
export type RecordingStatus = z.infer<typeof recordingStatusSchema>;

export const RECORDING_TRANSCRIPT_STATUSES = ["queued", "waiting_quota", "transcribing", "summarizing", "done", "failed"] as const;
export const recordingTranscriptStatusSchema = z.enum(RECORDING_TRANSCRIPT_STATUSES);
export type RecordingTranscriptStatus = z.infer<typeof recordingTranscriptStatusSchema>;

export const RECORDING_TRANSCRIPT_FAILURES = ["too_long", "source_unavailable", "transcribe_failed", "expired"] as const;
export const recordingTranscriptFailureSchema = z.enum(RECORDING_TRANSCRIPT_FAILURES);

export const RECORDING_CLOSE_REASONS = ["stopped", "timeout", "limit"] as const;
export const recordingCloseReasonSchema = z.enum(RECORDING_CLOSE_REASONS);

/** 録り手の入れ物。1 つの部の中では変えない（`adts` = モバイルの素の AAC） */
export const RECORDING_CONTAINERS = {
  webm: { contentType: "audio/webm" },
  mp4: { contentType: "audio/mp4" },
  adts: { contentType: "audio/aac" },
} as const;
export const recordingContainerSchema = z.enum(["webm", "mp4", "adts"]);
export type RecordingContainer = z.infer<typeof recordingContainerSchema>;

export const RECORDING_LIMITS = {
  /** 区切りを送る間隔（目安。サーバーは長さを見ない） */
  chunkIntervalSec: 10,
  chunkMaxBytes: 2 * 1024 * 1024,
  /** 1 録音の区切りの合計（全部の部を足した数） */
  maxChunks: 2_000,
  maxParts: 200,
  maxBytes: 200 * 1024 * 1024,
  maxDurationSec: 4 * 60 * 60,
  /** 署名つき URL の寿命（区切りの PUT・取り込みの PUT・再生の GET） */
  signedUrlTtlSec: 300,
  /** 区切りを送らない間（一時停止・無音の溜まり）に「生きている」を送る間隔。区切りを送っている間は要らない */
  heartbeatIntervalSec: 15,
  /** 合図がこれだけ途切れたら、サーバーが締めて届いた分をまとめる */
  autoCloseSec: 30 * 60,
  /** 締めたあとに端末の控えを受ける日数 */
  lateChunkDays: { browser: 3, mobile: 7 },
} as const;

/** 部の番号（1 から。始める・再開のたびに 1 つ増え、録り手の世代の番号を兼ねる） */
const partNo = z.number().int().min(1).max(RECORDING_LIMITS.maxParts);
/** 部の中の区切りの番号（0 から） */
const chunkSeq = z.number().int().min(0).max(RECORDING_LIMITS.maxChunks - 1);

/** 部ごとの区切りの数（0 から count-1 まで送った、という申告）。止める・再開のときに、抜けを見つけるために送る */
export const recordingPartCountSchema = z.object({
  part_no: partNo,
  chunk_count: z.number().int().min(0).max(RECORDING_LIMITS.maxChunks),
});
const partCounts = z
  .array(recordingPartCountSchema)
  .max(RECORDING_LIMITS.maxParts)
  .refine((ps) => new Set(ps.map((p) => p.part_no)).size === ps.length, "部の番号が重なっています");

/** 録り手の札。始める・再開のときに 1 回だけ返す。有効なのは最後の 1 つだけ */
const writerToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
/** 端末の見分け（端末が作る乱数の UUID。人や機種の情報を入れない） */
const deviceId = z.string().uuid();
const title = z.string().trim().min(1).max(200);
const isoInstant = z.string().datetime({ offset: true });

export const recordingIdParamSchema = z.object({ id: z.string().uuid() });

/** GET /recording/recordings */
export const listRecordingsQuerySchema = z.object({
  /** `mine` = 自分が扱う録音 / `shared` = 共有で見える、ほかの人の録音 */
  view: z.enum(["mine", "shared"]).default("mine"),
  source: recordingSourceSchema.optional(),
  client_id: z.string().uuid().optional(),
  facility_id: z.string().uuid().optional(),
  /** 録った日（JST）の範囲。両端を含む */
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  /** 隠した物だけを見る（`view=mine` だけ） */
  hidden: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});
export type ListRecordingsQuery = z.infer<typeof listRecordingsQuerySchema>;

/** POST /recording/recordings/sessions（Record の入口。業務の入口はモジュールの口から） */
export const startRecordingSessionSchema = z.object({
  /** 端末が作る鍵。同じ鍵の再送は同じ録音を返す（圏外で始めた録音を 2 行にしない） */
  client_token: z.string().uuid(),
  /** 画面で選んでいる事業所。本人の所属をサーバーが確かめる */
  facility_id: z.string().uuid(),
  title: title.optional(),
  container: recordingContainerSchema,
  device_id: deviceId,
  /** 同意を確かめた。確かめていなければ始められない */
  consent_confirmed: z.literal(true),
  live_enabled: z.boolean().default(false),
  /** 端末で録り始めた時刻（圏外で始めたとき。省略 = 今） */
  recorded_started_at: isoInstant.optional(),
});
export type StartRecordingSessionInput = z.infer<typeof startRecordingSessionSchema>;

/** POST /recording/recordings/:id/start（`waiting_start` の録音を、録音の窓で始める） */
export const beginRecordingSchema = z.object({
  container: recordingContainerSchema,
  device_id: deviceId,
  consent_confirmed: z.literal(true),
  live_enabled: z.boolean().default(false),
});
export type BeginRecordingInput = z.infer<typeof beginRecordingSchema>;

/** POST /recording/recordings/:id/resume（同じ端末だけ。新しい部を作り、札を替える） */
export const resumeRecordingSchema = z.object({
  container: recordingContainerSchema,
  device_id: deviceId,
  /** 前の部までの区切りの数。分からない部は載せない */
  parts: partCounts.default([]),
});
export type ResumeRecordingInput = z.infer<typeof resumeRecordingSchema>;

/**
 * POST /recording/recordings/:id/chunks（区切り 1 つの送り先）。
 * 前の部の送り残しも、**今の札**で、その部の番号を指して送る。古い札は `WRITER_REPLACED` で断る。
 */
export const issueRecordingChunkSchema = z.object({
  writer_token: writerToken,
  part_no: partNo,
  seq: chunkSeq,
  size_bytes: z.number().int().min(1).max(RECORDING_LIMITS.chunkMaxBytes),
});
export type IssueRecordingChunkInput = z.infer<typeof issueRecordingChunkSchema>;

/** POST /recording/recordings/:id/heartbeat */
export const recordingHeartbeatSchema = z.object({ writer_token: writerToken, paused: z.boolean() });
export type RecordingHeartbeatInput = z.infer<typeof recordingHeartbeatSchema>;

/**
 * POST /recording/recordings/:id/stop。全部の部の数を伝えて締める。同じ中身の再送は成功。
 * サーバーが締めたあとに控えを送り終えたときも、これを送り直すとまとめ直す。
 */
export const stopRecordingSchema = z.object({
  writer_token: writerToken,
  parts: partCounts.min(1),
  reason: z.enum(["stopped", "limit"]).default("stopped"),
});
export type StopRecordingInput = z.infer<typeof stopRecordingSchema>;

/** POST /recording/recordings/:id/release（窓・画面を離れる合図。締めない） */
export const releaseRecordingSchema = z.object({ writer_token: writerToken });
export type ReleaseRecordingInput = z.infer<typeof releaseRecordingSchema>;

/** POST /recording/recordings/:id/live（本人なら、録っていない画面からも切り替えられる） */
export const setRecordingLiveSchema = z.object({ enabled: z.boolean() });

/** 取り込める形式（音声だけ。引数つき・別名は正規化して表に照らす） */
export const RECORDING_UPLOAD_CONTENT_TYPES = ["audio/mpeg", "audio/mp4", "audio/wav", "audio/webm"] as const satisfies readonly RecordingContentType[];
export const recordingUploadContentTypeSchema = z
  .string()
  .max(100)
  .transform(normalizeRecordingContentType)
  .pipe(z.enum(RECORDING_UPLOAD_CONTENT_TYPES));

/** POST /recording/recordings（ファイルの取り込みの発行） */
export const createRecordingUploadSchema = z.object({
  client_token: z.string().uuid(),
  facility_id: z.string().uuid(),
  title,
  content_type: recordingUploadContentTypeSchema,
  size_bytes: z.number().int().min(1).max(RECORDING_LIMITS.maxBytes),
  consent_confirmed: z.literal(true),
  recorded_started_at: isoInstant.optional(),
});
export type CreateRecordingUploadInput = z.infer<typeof createRecordingUploadSchema>;

/** PATCH /recording/recordings/:id（扱う本人だけ） */
export const updateRecordingSchema = z
  .object({ title: title.optional(), hidden: z.boolean().optional() })
  .refine((v) => v.title !== undefined || v.hidden !== undefined, "変える項目がありません");
export type UpdateRecordingInput = z.infer<typeof updateRecordingSchema>;

/** PUT /recording/recordings/:id/sharing */
export const setRecordingSharingSchema = z
  .object({
    level: recordingShareLevelSchema,
    /** `facility` のときだけ。下限が事業所の録音では、録音の事業所のほかは断る */
    facility_id: z.string().uuid().optional(),
  })
  .refine((v) => (v.level === "facility") === (v.facility_id !== undefined), "事業所の指定が段と合いません");
export type SetRecordingSharingInput = z.infer<typeof setRecordingSharingSchema>;

/** 呼んだ人ができる操作。画面はこれで出し分ける（規則を画面に書かない） */
export const recordingCapabilitiesSchema = z.object({
  update: z.boolean(),
  share: z.boolean(),
  retry_transcript: z.boolean(),
});

export const recordingSchema = z.object({
  id: z.string().uuid(),
  facility_id: z.string().uuid(),
  /** 引けなければ null（消えた事業所・人） */
  facility_name: z.string().nullable(),
  recorder_user_id: z.string().uuid(),
  recorder_name: z.string().nullable(),
  keeper_user_id: z.string().uuid(),
  is_mine: z.boolean(),
  source: recordingSourceSchema,
  target_kind: recordingTargetKindSchema.nullable(),
  target_id: z.string().uuid().nullable(),
  client_id: z.string().uuid().nullable(),
  title: z.string(),
  status: recordingStatusSchema,
  share_level: recordingShareLevelSchema,
  share_floor: recordingShareFloorSchema,
  share_facility_id: z.string().uuid().nullable(),
  shared_at: z.string().nullable(),
  content_type: z.string().nullable(),
  size_bytes: z.number().int().nullable(),
  duration_sec: z.number().nullable(),
  /** 届かなかった区切りがある（「一部が欠けています」） */
  is_partial: z.boolean(),
  /** いまの文字起こしの状態。まだ無ければ null（本文は `/transcript`） */
  transcript_status: recordingTranscriptStatusSchema.nullable(),
  hidden: z.boolean(),
  /** 休んでいる間（アーカイブ中）に管理者が最後に引き取った日時。録った本人にだけ返す（ほかの人には null） */
  last_taken_over_at: z.string().nullable(),
  recorded_started_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  can: recordingCapabilitiesSchema,
});
export type RecordingView = z.infer<typeof recordingSchema>;

/** 本人にだけ返すセッションの様子 */
export const recordingSessionSchema = z.object({
  recording_id: z.string().uuid(),
  current_part: z.number().int(),
  device_id: z.string().uuid(),
  paused: z.boolean(),
  live_enabled: z.boolean(),
  last_seen_at: z.string(),
  released_at: z.string().nullable(),
  stop_requested_at: z.string().nullable(),
  closed_at: z.string().nullable(),
  close_reason: recordingCloseReasonSchema.nullable(),
});
export type RecordingSessionView = z.infer<typeof recordingSessionSchema>;

/** 始める・再開の応答。`writer_token` はここでしか返さない（端末の控えと一緒に持つ） */
export const recordingSessionGrantSchema = z.object({
  recording: recordingSchema,
  session: recordingSessionSchema,
  writer_token: writerToken,
  part_no: partNo,
});
export type RecordingSessionGrant = z.infer<typeof recordingSessionGrantSchema>;

/** サーバーから録り手への合図。区切りの発行と「生きている」の両方の応答に載る */
export const recordingSignalsSchema = z.object({
  /** 別の画面・端末から止める依頼が来ている。残りを送って `stop` を呼ぶ */
  stop_requested: z.boolean(),
  live_enabled: z.boolean(),
});
export type RecordingSignals = z.infer<typeof recordingSignalsSchema>;

/** 署名つき PUT。`headers` は**そのまま全部**付ける（署名に入っている） */
export const signedPutSchema = z.object({
  url: z.string().url(),
  headers: z.record(z.string(), z.string()),
  expires_in: z.number().int(),
});

/** 区切りの PUT は `If-None-Match: *` つき。S3 の 412 は「もう届いている」なので成功として扱う */
export const recordingChunkGrantSchema = z.object({ upload: signedPutSchema, signals: recordingSignalsSchema });
export type RecordingChunkGrant = z.infer<typeof recordingChunkGrantSchema>;

export const recordingUploadGrantSchema = z.object({ recording: recordingSchema, upload: signedPutSchema });
export type RecordingUploadGrant = z.infer<typeof recordingUploadGrantSchema>;

export const recordingOpenSessionsSchema = z.object({
  items: z.array(z.object({ recording: recordingSchema, session: recordingSessionSchema })),
});

/** 今動いている物（本人の全端末ぶん）。録っている間は `session`、終わったあとは `progress` を見る */
/** 一覧の 1 行。`session` は、録っている途中の自分の録音にだけ載る（途切れの判定は `server_time` と比べる） */
export const recordingListItemSchema = recordingSchema.extend({ session: recordingSessionSchema.nullable() });
export type RecordingListItem = z.infer<typeof recordingListItemSchema>;
export const recordingListSchema = z.object({
  items: z.array(recordingListItemSchema),
  total: z.number().int(),
  /** サーバーの今（`recordingActivitySchema` と同じ使い方） */
  server_time: z.string(),
});
export type RecordingList = z.infer<typeof recordingListSchema>;

/** 共有先に選べる事業所 */
export const recordingShareFacilitiesSchema = z.object({ items: z.array(z.object({ id: z.string().uuid(), name: z.string() })) });

export const recordingActivitySchema = z.object({
  items: z.array(
    z.object({
      recording: recordingSchema,
      session: recordingSessionSchema.nullable(),
      progress: transcriptionProgressSchema.nullable(),
    }),
  ),
  /** サーバーの今（経過時間と途切れの判定に使う。端末の時計を使わない） */
  server_time: z.string(),
});
export type RecordingActivity = z.infer<typeof recordingActivitySchema>;

export const recordingPlaybackUrlSchema = z.object({ url: z.string().url(), expires_in: z.number().int() });

export const recordingTranscriptEntrySchema = z.object({
  speaker: z.string().nullable(),
  text: z.string(),
  startSec: z.number().nullable(),
  endSec: z.number().nullable(),
});

/** 録音の始まりからの秒。どの発言か分からなければ null（押しても飛べないだけで、項目は出す） */
const summaryStartSec = z.number().min(0).nullable();
/** 話の区切り。`start_sec` から次の章の手前まで */
export const recordingChapterSchema = z.object({ title: z.string().min(1), summary: z.string(), start_sec: z.number().min(0) });
export const recordingDecisionSchema = z.object({ text: z.string().min(1), start_sec: summaryStartSec });
/** `assignee` / `due` は、話の中で言われた言葉のまま（人や日付に結び付けない）。言われていなければ null */
export const recordingTodoSchema = z.object({ text: z.string().min(1), assignee: z.string().nullable(), due: z.string().nullable(), start_sec: summaryStartSec });

/**
 * 録音の要約。ドライブの録音の形に、時刻つきの章・決まった事・やる事を足した物。
 * 足した 3 つは前の版の要約には無い。`todos` があるときも、同じ中身を `action_items` に文で入れる（前の画面と業務の表示のため）。
 */
export const recordingSummarySchema = userFileSummarySchema.extend({
  chapters: z.array(recordingChapterSchema).optional(),
  decisions: z.array(recordingDecisionSchema).optional(),
  todos: z.array(recordingTodoSchema).optional(),
});
export type RecordingSummary = z.infer<typeof recordingSummarySchema>;

/** GET /recording/recordings/:id/transcript。まだ 1 度も始まっていなければ `transcript` が null */
export const recordingTranscriptSchema = z.object({
  id: z.string().uuid(),
  recording_id: z.string().uuid(),
  generation: z.number().int().min(1),
  status: recordingTranscriptStatusSchema,
  failure_reason: recordingTranscriptFailureSchema.nullable(),
  entries: z.array(recordingTranscriptEntrySchema).nullable(),
  text: z.string().nullable(),
  summary: recordingSummarySchema.nullable(),
  progress: transcriptionProgressSchema.nullable(),
  duration_sec: z.number().nullable(),
  requested_at: z.string(),
  completed_at: z.string().nullable(),
});
export type RecordingTranscriptView = z.infer<typeof recordingTranscriptSchema>;
export const recordingTranscriptResponseSchema = z.object({ transcript: recordingTranscriptSchema.nullable() });

const businessSource = z.enum(["nursing", "service-conference", "assessment"]) satisfies z.ZodType<RecordingBusinessSource>;
/** 1 回に読める件数 */
export const BUSINESS_RECORDINGS_MAX = 200;
const businessIds = z.array(z.string().uuid()).max(BUSINESS_RECORDINGS_MAX);
export const readBusinessRecordingsSchema = z.object({ source: businessSource, ids: businessIds, with_text: z.boolean() });
export type ReadBusinessRecordingsInput = z.infer<typeof readBusinessRecordingsSchema>;
export const readBusinessTranscriptsSchema = z.object({ source: businessSource, ids: businessIds });
export type ReadBusinessTranscriptsInput = z.infer<typeof readBusinessTranscriptsSchema>;

/** 人に見える録音 1 件。`text` / `entries` / `summary` は `with_text` の時だけ（それ以外は null。有無は `has_text`） */
export type BusinessRecordingItem = Pick<RecordingView, "id" | "client_id" | "facility_id" | "target_id" | "is_mine" | "status" | "content_type" | "size_bytes" | "duration_sec" | "recorded_started_at" | "transcript_status"> &
  Pick<RecordingTranscriptView, "failure_reason" | "progress" | "text" | "entries" | "summary"> & { has_text: boolean };

/** 下書きのジョブに渡す 1 件。`ready` = 今の版に文字がある（要約の途中も含む。話し声が無ければ空の文字） */
export type BusinessTranscriptItem = {
  id: string; client_id: string | null; facility_id: string | null; target_id: string | null;
  state: "waiting" | "ready" | "failed"; duration_sec: number | null; text: string | null; entries: RecordingTranscriptView["entries"];
};

/**
 * 録り手の動き:
 * - `WRITER_REPLACED` … 別の画面が引き継いだ。録音を止め、控えを残す（自動で取り返さない）
 * - `OTHER_DEVICE` … 再開は録っていた端末だけ
 * - `RECORDING_CLOSED` … 締めた。新しい部は作れない（送り残しは期限まで `chunks` → `stop` で受ける）
 * - `LATE_WINDOW_OVER` … 送り残しを受ける期限を過ぎた
 * - `RECORDING_LIMIT` … 数か大きさの上限。`stop`（reason=limit）して次の録音に続ける
 */
export const RECORDING_ERROR_CODES = [
  "RECORDING_NOT_FOUND",
  "RECORDING_FORBIDDEN",
  "CREDENTIAL_NOT_ALLOWED",
  "FACILITY_NOT_ALLOWED",
  "WRITER_REPLACED",
  "OTHER_DEVICE",
  "RECORDING_CLOSED",
  "LATE_WINDOW_OVER",
  "RECORDING_LIMIT",
  "INVALID_STATE",
  "SHARE_BELOW_FLOOR",
  "UPLOAD_NOT_COMPLETED",
  "FILE_TYPE_NOT_ALLOWED",
  "FILE_TOO_LARGE",
] as const;
export type RecordingErrorCode = (typeof RECORDING_ERROR_CODES)[number];

/** 取り込んだ形式のキーの拡張子（サーバーがキーを作るとき） */
export function recordingExtensionFor(contentType: (typeof RECORDING_UPLOAD_CONTENT_TYPES)[number]): string {
  return RECORDING_FORMATS[contentType].transcribeFormat === "mp4" ? "m4a" : RECORDING_FORMATS[contentType].transcribeFormat;
}
