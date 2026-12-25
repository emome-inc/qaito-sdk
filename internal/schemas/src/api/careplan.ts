import { z } from "zod";
import { ocrExtraPartsSchema } from "../ocr-images";
import { recordFacilityIdField } from "./record-facility";

/** 第1表のステータス。遷移規則は持たない（`careplan:write` があれば任意に動かせる既存契約）。 */
export const careplanStatusValues = [
  "draft",
  "review",
  "approved",
  "active",
  "expired",
  "revised",
] as const;

export const careplanCreationKindValues = ["first", "referral", "continuing"] as const;
export type CareplanCreationKind = (typeof careplanCreationKindValues)[number];

/** 第1表の認定の状態（認定済・申請中）。`kyotaku_plans.certification_state` */
export const careplanCertificationStateValues = ["certified", "applying"] as const;
export type CareplanCertificationState = (typeof careplanCertificationStateValues)[number];

/** 生活援助中心型の算定理由（一人暮らし・家族等が障害・疾病等・その他）。`kyotaku_plans.life_support_reason_code` */
export const careplanLifeSupportReasonCodeValues = ["living_alone", "family_disability", "other"] as const;
export type CareplanLifeSupportReasonCode = (typeof careplanLifeSupportReasonCodeValues)[number];

const sheet1LegalFields = {
  planDate: z.string().date(),
  firstPlanDate: z.string().date(),
  creationKind: z.enum(careplanCreationKindValues),
  certificationState: z.enum(careplanCertificationStateValues),
  reviewBoardOpinion: z.string().max(5000),
  lifeSupportReasonCode: z.enum(careplanLifeSupportReasonCodeValues),
  explainedOn: z.string().date(),
  consentedOn: z.string().date(),
  consentedBy: z.string().max(200),
  deliveredOn: z.string().date(),
} as const;
const sheet1LegalFieldsCreate = Object.fromEntries(
  Object.entries(sheet1LegalFields).map(([k, s]) => [k, s.optional()]),
) as { [K in keyof typeof sheet1LegalFields]: z.ZodOptional<(typeof sheet1LegalFields)[K]> };
const sheet1LegalFieldsUpdate = Object.fromEntries(
  Object.entries(sheet1LegalFields).map(([k, s]) => [k, s.nullish()]),
) as { [K in keyof typeof sheet1LegalFields]: z.ZodOptional<z.ZodNullable<(typeof sheet1LegalFields)[K]>> };

const needApiSchema = z.object({
  sortOrder: z.number().int().min(0).optional(),
  need: z.string().max(2000).optional(),
  longTermGoal: z.string().max(2000).optional(),
  longTermGoalPeriodStart: z.string().date().optional(),
  longTermGoalPeriodEnd: z.string().date().optional(),
  shortTermGoal: z.string().max(2000).optional(),
  shortTermGoalPeriodStart: z.string().date().optional(),
  shortTermGoalPeriodEnd: z.string().date().optional(),
  serviceContent: z.string().max(2000).optional(),
  serviceType: z.string().max(200).optional(),
  providerName: z.string().max(200).optional(),
  frequency: z.string().max(200).optional(),
  periodStart: z.string().date().optional(),
  periodEnd: z.string().date().optional(),
});

export const careplanScheduleFrequencyValues = ["weekly", "biweekly_a", "biweekly_b", "monthly"] as const;
export type CareplanScheduleFrequency = (typeof careplanScheduleFrequencyValues)[number];

const scheduleApiSchema = z.object({
  /**
   * 曜日。**保存形は 0=日〜6=土**（JS / ISO と同じ）だが、`7`（日曜）も受ける。
   * 画面は月=1..日=7 で送っており、旧 api の `max(6)` では**画面で作った日曜の予定を
   * api から更新できなかった**（保存済みデータにも 7 が入っている）。
   * core が `7 → 0` に正規化して保存し、帳票側（forms.ts）は従来どおり両方を解釈する。
   */
  dayOfWeek: z.number().int().min(0).max(7),
  startTime: z.string().max(10).optional(),
  endTime: z.string().max(10).optional(),
  serviceContent: z.string().max(2000).optional(),
  serviceType: z.string().max(200).optional(),
  providerName: z.string().max(200).optional(),
  memo: z.string().max(2000).optional(),
  serviceOfficeId: z.string().guid().optional(),
  serviceTypeCode: z.string().regex(/^[0-9A-Z]{2}$/).optional(),
  serviceCode: z.string().regex(/^[0-9A-Z]{6}$/).optional(),
  frequency: z.enum(careplanScheduleFrequencyValues).optional(),
  isInsured: z.boolean().optional(),
});

/**
 * POST /care-plan/plans リクエストボディ。
 *
 * `version` は受け付けない（core が同一 (client, plan_type) の MAX+1 を
 * advisory lock 下で採番する）。`createdByUserId` も受け付けない（Principal から入る）。
 */
export const createCareplanApiSchema = z.object({
  clientId: z.string().guid(),
  facilityId: recordFacilityIdField,
  source: z.enum(["internal", "external"]).default("internal"),
  status: z.enum(careplanStatusValues).default("draft"),
  careManagerName: z.string().max(200).optional(),
  careManagerOffice: z.string().max(200).optional(),
  assessmentId: z.string().guid().optional(),
  certificationId: z.string().guid().optional(),
  clientWishes: z.string().max(5000).optional(),
  familyWishes: z.string().max(5000).optional(),
  overallPolicy: z.string().max(5000).optional(),
  lifeSupportReason: z.string().max(5000).optional(),
  ...sheet1LegalFieldsCreate,
  effectiveFrom: z.string().date().optional(),
  effectiveUntil: z.string().date().optional(),
  needs: z.array(needApiSchema).max(50).optional(),
  schedules: z.array(scheduleApiSchema).max(100).optional(),
});

/**
 * PATCH /care-plan/plans/:id リクエストボディ。
 *
 * - `clientId` は不変（別利用者への付け替えは facility 境界・請求の前提を壊す）
 * - `status` は状態変更（PATCH /plans/:id/status）が唯一の口。承認遷移の通知が
 *   そこにしか無いため、更新の口から動かすと通知が黙って飛ばなくなる
 * - `version` はサーバ採番
 * - `null` を渡すと**その列を空にする**（画面の「入力を消して保存」を表現するため）
 */
export const updateCareplanApiSchema = z.object({
  source: z.enum(["internal", "external"]).optional(),
  careManagerName: z.string().max(200).nullish(),
  careManagerOffice: z.string().max(200).nullish(),
  assessmentId: z.string().guid().nullish(),
  certificationId: z.string().guid().nullish(),
  clientWishes: z.string().max(5000).nullish(),
  familyWishes: z.string().max(5000).nullish(),
  overallPolicy: z.string().max(5000).nullish(),
  lifeSupportReason: z.string().max(5000).nullish(),
  ...sheet1LegalFieldsUpdate,
  effectiveFrom: z.string().date().nullish(),
  effectiveUntil: z.string().date().nullish(),
  needs: z.array(needApiSchema).max(50).optional(),
  schedules: z.array(scheduleApiSchema).max(100).optional(),
});

const isoInstant = z.string().max(40).refine((v) => !Number.isNaN(Date.parse(v)));
export const careplanNeedRowRefSchema = z.object({ id: z.string().guid(), updatedAt: isoInstant });
const sheetRowRef = { id: z.string().guid().optional(), updatedAt: isoInstant.optional(), isNew: z.literal(true).optional() };
export const updateCareplanSheetApiSchema = updateCareplanApiSchema.extend({
  needs: z.array(needApiSchema.extend(sheetRowRef)).max(50).optional(),
  needsKnown: z.array(careplanNeedRowRefSchema).max(100).optional(),
  needsDropNew: z.array(z.string().guid()).max(50).optional(),
  schedules: z.array(scheduleApiSchema.extend(sheetRowRef)).max(100).optional(),
  schedulesKnown: z.array(careplanNeedRowRefSchema).max(200).optional(),
});
export type UpdateCareplanSheetApi = z.infer<typeof updateCareplanSheetApiSchema>;

/** PATCH /care-plan/plans/:id/status リクエストボディ */
export const updateCareplanStatusApiSchema = z.object({
  status: z.enum(careplanStatusValues),
});

export type CreateCareplanApi = z.infer<typeof createCareplanApiSchema>;

export const receiveExternalKyotakuPlanApiSchema = createCareplanApiSchema
  .omit({ clientId: true, source: true, status: true })
  .extend({
    intake: z.enum(["ocr", "manual"]),
    stagedId: z.string().guid().optional(),
    fileName: z.string().trim().min(1).max(255).optional(),
    careOfficeId: z.string().guid().optional(),
    careManagerId: z.string().guid().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.intake === "ocr" && v.stagedId === undefined) {
      ctx.addIssue({ code: "custom", path: ["stagedId"], message: "読み取りのときは元の書類が要ります" });
    }
    if (v.intake === "manual" && (v.stagedId !== undefined || v.fileName !== undefined)) {
      ctx.addIssue({ code: "custom", path: ["stagedId"], message: "手で写したものに元の書類は付けません" });
    }
  });

export type ReceiveExternalKyotakuPlanApi = z.infer<typeof receiveExternalKyotakuPlanApiSchema>;

export const receiveLinkedKyotakuPlanApiSchema = createCareplanApiSchema
  .omit({ clientId: true, source: true, status: true })
  .extend({
    linkFileId: z.string().guid(),
    careOfficeId: z.string().guid().optional(),
  });
export type ReceiveLinkedKyotakuPlanApi = z.infer<typeof receiveLinkedKyotakuPlanApiSchema>;
export type UpdateCareplanApi = z.infer<typeof updateCareplanApiSchema>;
export type UpdateCareplanStatusApi = z.infer<typeof updateCareplanStatusApiSchema>;

const conferenceAttendeeApiSchema = z.object({
  name: z.string().max(200).optional(),
  role: z.string().max(200).optional(),
  affiliation: z.string().max(200).optional(),
});

const conferenceInviteeApiSchema = z.object({
  name: z.string().max(200).optional(),
  role: z.string().max(200).optional(),
  affiliation: z.string().max(200).optional(),
  response: z.enum(["pending", "attend", "absent"]).optional(),
});
/** 欠席者への照会（照会した日・内容・回答） */
const conferenceInquiryApiSchema = z.object({
  to: z.string().max(200).optional(),
  affiliation: z.string().max(200).optional(),
  sentOn: z.string().date().optional(),
  content: z.string().max(2000).optional(),
  answer: z.string().max(2000).optional(),
  answeredOn: z.string().date().optional(),
});
const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
/** 会議の状態（planned = 招集した・まだ開いていない / held = 開いた） */
export const CAREPLAN_CONFERENCE_STATUSES = ["planned", "held"] as const;

/** POST /care-plan/plans/:id/conferences リクエストボディ（status を省けば held = 開いた会議の記録） */
export const createCareplanConferenceApiSchema = z.object({
  facilityId: recordFacilityIdField,
  heldOn: z.string().date(),
  status: z.enum(CAREPLAN_CONFERENCE_STATUSES).optional(),
  startTime: timeOfDay.optional(),
  endTime: timeOfDay.optional(),
  invitees: z.array(conferenceInviteeApiSchema).max(20).optional(),
  inquiries: z.array(conferenceInquiryApiSchema).max(20).optional(),
  location: z.string().max(500).optional(),
  attendees: z.array(conferenceAttendeeApiSchema).max(20).optional(),
  agendaItems: z.string().max(5000).optional(),
  conclusion: z.string().max(5000).optional(),
  remainingIssues: z.string().max(5000).optional(),
  memo: z.string().max(5000).optional(),
});

/** PATCH /care-plan/plans/:id/conferences/:conferenceId リクエストボディ（null = 空にする） */
export const updateCareplanConferenceApiSchema = z.object({
  heldOn: z.string().date().optional(),
  status: z.enum(CAREPLAN_CONFERENCE_STATUSES).optional(),
  startTime: timeOfDay.nullish(),
  endTime: timeOfDay.nullish(),
  invitees: z.array(conferenceInviteeApiSchema).max(20).nullish(),
  inquiries: z.array(conferenceInquiryApiSchema).max(20).nullish(),
  location: z.string().max(500).nullish(),
  attendees: z.array(conferenceAttendeeApiSchema).max(20).nullish(),
  agendaItems: z.string().max(5000).nullish(),
  conclusion: z.string().max(5000).nullish(),
  remainingIssues: z.string().max(5000).nullish(),
  memo: z.string().max(5000).nullish(),
  updatedAt: isoInstant.optional(),
});

export type CreateCareplanConferenceApi = z.infer<typeof createCareplanConferenceApiSchema>;
export type UpdateCareplanConferenceApi = z.infer<typeof updateCareplanConferenceApiSchema>;

export const PROGRESS_NOTE_KINDS = ["visit", "phone", "conference", "contact", "document", "other"] as const;
export type ProgressNoteKind = (typeof PROGRESS_NOTE_KINDS)[number];
const progressNoteKindField = z.enum(PROGRESS_NOTE_KINDS);

/** POST /care-plan/plans/:id/progress-notes リクエストボディ */
export const createCareplanProgressNoteApiSchema = z.object({
  facilityId: recordFacilityIdField,
  recordedOn: z.string().date(),
  itemLabel: z.string().max(200).optional(),
  /** 省けば other */
  kind: progressNoteKindField.optional(),
  /** 相手（本人・家族・事業所・医療機関 など） */
  counterpart: z.string().max(200).optional(),
  /** 訪問の場所（居宅・病院 など） */
  place: z.string().max(200).optional(),
  content: z.string().max(5000),
});

/** PATCH /care-plan/plans/:id/progress-notes/:noteId リクエストボディ */
export const updateCareplanProgressNoteApiSchema = z.object({
  recordedOn: z.string().date().optional(),
  itemLabel: z.string().max(200).nullish(),
  kind: progressNoteKindField.optional(),
  counterpart: z.string().max(200).nullish(),
  place: z.string().max(200).nullish(),
  content: z.string().max(5000).optional(),
});

/**
 * POST /kyotaku-plan/clients/:client_id/progress-notes リクエストボディ（利用者ごと）。
 * `carePlanId` を省けば計画に結ばない（計画が無い時期・相談の段階）。渡すならその利用者の計画。
 */
export const createClientProgressNoteApiSchema = createCareplanProgressNoteApiSchema.extend({
  carePlanId: z.string().uuid().optional(),
});

/** GET /kyotaku-plan/clients/:client_id/progress-notes の期間（両端を含む・省けば全部）と種類 */
export const listClientProgressNotesQuerySchema = z.object({
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  kind: progressNoteKindField.optional(),
});

export type CreateCareplanProgressNoteApi = z.infer<typeof createCareplanProgressNoteApiSchema>;
export type UpdateCareplanProgressNoteApi = z.infer<typeof updateCareplanProgressNoteApiSchema>;
export type CreateClientProgressNoteApi = z.infer<typeof createClientProgressNoteApiSchema>;
export type ListClientProgressNotesQuery = z.infer<typeof listClientProgressNotesQuerySchema>;

/** POST /care-plan/plans/:id/needs リクエストボディ（第2表の 1 行）。`sortOrder` を省けば末尾 */
export const createCareplanNeedApiSchema = needApiSchema;
/** 日付の欄を消すときの空文字（更新だけ） */
const dateOrEmpty = z.union([z.string().date(), z.literal("")]);
const rowVersionField = { updatedAt: isoInstant.optional() };
/** PATCH /care-plan/plans/:id/needs/:needId リクエストボディ（渡したキーだけ。空文字で消す） */
export const updateCareplanNeedApiSchema = needApiSchema
  .extend({
    longTermGoalPeriodStart: dateOrEmpty,
    longTermGoalPeriodEnd: dateOrEmpty,
    shortTermGoalPeriodStart: dateOrEmpty,
    shortTermGoalPeriodEnd: dateOrEmpty,
    periodStart: dateOrEmpty,
    periodEnd: dateOrEmpty,
  })
  .partial()
  .extend(rowVersionField);
/** POST /care-plan/plans/:id/schedules リクエストボディ（第3表の 1 行） */
export const createCareplanScheduleApiSchema = scheduleApiSchema;
/** PATCH /care-plan/plans/:id/schedules/:scheduleId リクエストボディ（渡したキーだけ。空文字で消す） */
export const updateCareplanScheduleApiSchema = scheduleApiSchema.partial().extend(rowVersionField);
/** DELETE /care-plan/plans/:id/needs/:needId・/schedules/:scheduleId のクエリ（読んだときの行の版・省けば見ない） */
export const deleteCareplanRowQuerySchema = z.object(rowVersionField);
export type DeleteCareplanRowQuery = z.infer<typeof deleteCareplanRowQuerySchema>;

export type CreateCareplanNeedApi = z.infer<typeof createCareplanNeedApiSchema>;
export type UpdateCareplanNeedApi = z.infer<typeof updateCareplanNeedApiSchema>;
export type CreateCareplanScheduleApi = z.infer<typeof createCareplanScheduleApiSchema>;
export type UpdateCareplanScheduleApi = z.infer<typeof updateCareplanScheduleApiSchema>;

/** OCR で受け付ける MIME タイプ（利用者台帳・アセスメントの OCR と同一セット） */
export const CAREPLAN_OCR_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
] as const;

/** POST /care-plan/ocr/analyze リクエストボディ（居宅サービス計画書の画像 / PDF を読み取る） */
export const careplanOcrAnalyzeApiSchema = z.object({
  base64_content: z.string().min(1),
  mime_type: z.enum(CAREPLAN_OCR_MIME_TYPES),
  /** 写真を上から帯に分けた続き（`../ocr-images`） */
  extra_parts: ocrExtraPartsSchema.optional(),
});

/** POST /care-plan/plans/generate-draft リクエストボディ（利用者情報・アセスメントから素案を作る） */
export const generateCareplanDraftApiSchema = z.object({
  client_id: z.string().uuid(),
  /** 通所などのアセスメント（client.assessments） */
  assessment_id: z.string().uuid().optional(),
  /** 居宅のアセスメント（client.kyotaku_assessments）の回。省くといちばん新しい回 */
  kyotaku_assessment_id: z.string().uuid().optional(),
  /** いま直している計画書。その前の版を「前の計画」にし、この計画書の文は書きかけとして渡す（根拠にしない）。省くと最新の版が「前の計画」 */
  plan_id: z.string().uuid().optional(),
});

export type CareplanOcrAnalyzeApi = z.infer<typeof careplanOcrAnalyzeApiSchema>;
export type GenerateCareplanDraftApi = z.infer<typeof generateCareplanDraftApiSchema>;

export const kyotakuHomeCountsQuerySchema = z.object({
  view: z.enum(["mine", "all"]).optional(),
  facility_id: z.string().uuid().optional(),
});
export const kyotakuMonthJudgementsQuerySchema = z.object({
  facility_id: z.string().uuid(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  client_id: z.string().uuid().optional(),
});
export type KyotakuMonthJudgementsQuery = z.infer<typeof kyotakuMonthJudgementsQuerySchema>;
export type KyotakuHomeCountsQuery = z.infer<typeof kyotakuHomeCountsQuerySchema>;

/**
 * GET /kyotaku-plan/clients/:client_id/monitoring-bundle — 利用者のモニタリングの束（一覧・選んだ回の紙の値・対象にできるケアプラン）。
 * `pick_id` は選ぶ回（省けば・利用者の回に見つからなければ実施日の新しい回。形の違う値も「見つからない」に倒す）。
 */
export const kyotakuMonitoringBundleQuerySchema = z.object({
  pick_id: z.string().max(100).optional(),
});
export type KyotakuMonitoringBundleQuery = z.infer<typeof kyotakuMonitoringBundleQuerySchema>;

/** 例文を置く欄（計画書の第 1・2 表の欄と、支援経過） */
export const KYOTAKU_PHRASE_FIELDS = ["wishes", "policy", "need", "long_goal", "short_goal", "service_content", "progress"] as const;
export type KyotakuPhraseField = (typeof KYOTAKU_PHRASE_FIELDS)[number];
/** 共有の範囲（org = 組織 / facility = 事業所 / mine = 本人だけ） */
export const KYOTAKU_PHRASE_SHARES = ["org", "facility", "mine"] as const;

/** GET /kyotaku-plan/phrases の絞り込み */
export const listKyotakuPlanPhrasesQuerySchema = z.object({
  field: z.enum(KYOTAKU_PHRASE_FIELDS).optional(),
});

/** POST /kyotaku-plan/phrases。share = facility なら facilityId が要る。利用者の名前など個人の情報を入れない */
export const createKyotakuPlanPhraseApiSchema = z.object({
  field: z.enum(KYOTAKU_PHRASE_FIELDS),
  title: z.string().trim().min(1).max(100),
  body: z.string().trim().min(1).max(2000),
  share: z.enum(KYOTAKU_PHRASE_SHARES).optional(),
  facilityId: z.string().uuid().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

/** PATCH /kyotaku-plan/phrases/:id（渡したキーだけ。共有の範囲は変えない） */
export const updateKyotakuPlanPhraseApiSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  body: z.string().trim().min(1).max(2000).optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

export type ListKyotakuPlanPhrasesQuery = z.infer<typeof listKyotakuPlanPhrasesQuerySchema>;
export type CreateKyotakuPlanPhraseApi = z.infer<typeof createKyotakuPlanPhraseApiSchema>;
export type UpdateKyotakuPlanPhraseApi = z.infer<typeof updateKyotakuPlanPhraseApiSchema>;

/** 相談の経路 */
export const kyotakuIntakeRouteOptions = [
  { value: "self", label: "本人" },
  { value: "family", label: "家族" },
  { value: "houkatsu", label: "地域包括支援センター" },
  { value: "hospital", label: "病院・診療所" },
  { value: "care_office", label: "ほかの居宅・事業所" },
  { value: "municipality", label: "市町村" },
  { value: "other", label: "その他" },
] as const;
/** 相談の状態（open = 対応中 / contracted = 契約して利用者に登録した / closed = 契約に至らず終えた） */
export const kyotakuIntakeStatusOptions = [
  { value: "open", label: "対応中" },
  { value: "contracted", label: "契約・登録済み" },
  { value: "closed", label: "終了" },
] as const;
const intakeRoute = z.enum(kyotakuIntakeRouteOptions.map((o) => o.value) as [string, ...string[]]);

/** POST /kyotaku-plan/intakes */
export const createKyotakuIntakeApiSchema = z.object({
  facilityId: z.string().uuid().optional(),
  receivedOn: z.string().date(),
  route: intakeRoute,
  /** 相談した人（本人なら空でよい） */
  consulterName: z.string().max(100).optional(),
  /** 相談した人の続柄・所属（長女・〇〇病院の MSW など） */
  consulterRelation: z.string().max(100).optional(),
  /** 相談の対象の人（利用者として登録する前の名前） */
  personName: z.string().trim().min(1).max(100),
  personNameKana: z.string().max(100).optional(),
  phone: z.string().max(30).optional(),
  mainComplaint: z.string().max(4000),
  response: z.string().max(4000).optional(),
});

/** PATCH /kyotaku-plan/intakes/:id（渡したキーだけ。状態は open / closed だけ〔contracted は登録の口が立てる〕） */
export const updateKyotakuIntakeApiSchema = z.object({
  receivedOn: z.string().date().optional(),
  route: intakeRoute.optional(),
  consulterName: z.string().max(100).nullish(),
  consulterRelation: z.string().max(100).nullish(),
  personName: z.string().trim().min(1).max(100).optional(),
  personNameKana: z.string().max(100).nullish(),
  phone: z.string().max(30).nullish(),
  mainComplaint: z.string().max(4000).optional(),
  response: z.string().max(4000).nullish(),
  status: z.enum(["open", "closed"]).optional(),
});

/** GET /kyotaku-plan/intakes の絞り込み */
export const listKyotakuIntakesQuerySchema = z.object({
  status: z.enum(kyotakuIntakeStatusOptions.map((o) => o.value) as [string, ...string[]]).optional(),
  client_id: z.string().uuid().optional(),
});

/** POST /kyotaku-plan/intakes/:id/register-client — 契約したら利用者に登録する（client の口・氏名は人が確かめて入れる） */
export const registerKyotakuIntakeClientApiSchema = z.object({
  familyName: z.string().trim().min(1).max(50),
  givenName: z.string().trim().max(50).optional(),
  familyNameKana: z.string().max(50).optional(),
  givenNameKana: z.string().max(50).optional(),
  birthDate: z.string().date().optional(),
});

export type CreateKyotakuIntakeApi = z.infer<typeof createKyotakuIntakeApiSchema>;
export type UpdateKyotakuIntakeApi = z.infer<typeof updateKyotakuIntakeApiSchema>;
export type ListKyotakuIntakesQuery = z.infer<typeof listKyotakuIntakesQuerySchema>;
export type RegisterKyotakuIntakeClientApi = z.infer<typeof registerKyotakuIntakeClientApiSchema>;
