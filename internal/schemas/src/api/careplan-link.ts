import { z } from "zod";
import { normalizeKanaName } from "../kana";
import { OFFICE_NUMBER_MESSAGE, OFFICE_NUMBER_RE } from "../office-number";

/** POST /careplan-link/service-offices — サービス提供事業所の登録。 */
export const createServiceOfficeApiSchema = z.object({
  /** 事業所番号（10 桁。DB の CHECK と同じ形） */
  officeNumber: z.string().trim().toUpperCase().regex(OFFICE_NUMBER_RE, OFFICE_NUMBER_MESSAGE),
  /** サテライト（枝番）。`varchar(2)` */
  satelliteCode: z.string().trim().max(2).nullable().optional(),
  name: z.string().trim().min(1).max(200),
  nameKana: z.string().max(200).transform(normalizeKanaName).nullable().optional(),
  /** 自社の事業所として紐づけるときだけ。他社の事業所は省略（null） */
  facilityId: z.string().uuid().nullable().optional(),
});
export type CreateServiceOfficeApiInput = z.infer<typeof createServiceOfficeApiSchema>;

/** POST /careplan-link/service-offices/:id/facility — 他社として入っている名簿の行を自社の事業所に結ぶ。 */
export const attachServiceOfficeFacilityApiSchema = z.object({
  /** 結ぶ自社の事業所 */
  facilityId: z.string().uuid(),
});
export type AttachServiceOfficeFacilityApiInput = z.infer<typeof attachServiceOfficeFacilityApiSchema>;

/**
 * POST /careplan-link/service-offices/register-facility — 自社の事業所を、事業所の台帳の番号と名前で名簿に登録する。
 * 番号・名前は受けない（台帳から取る。画面や AI から別の番号を入れさせない）。
 */
export const registerFacilityServiceOfficeApiSchema = z.object({
  /** 登録する自社の事業所 */
  facilityId: z.string().uuid(),
});
export type RegisterFacilityServiceOfficeApiInput = z.infer<typeof registerFacilityServiceOfficeApiSchema>;

/**
 * GET /careplan-link/service-offices の絞り込み（どれも省略可）。
 * `unlinked=true` は事業所に結ばれていない行（他社として入っている行）だけ。
 */
export const listServiceOfficesQuerySchema = z.object({
  facilityId: z.string().uuid().optional(),
  officeNumber: z.string().trim().min(1).max(20).optional(),
  unlinked: z.enum(["true", "false"]).optional(),
});
export type ListServiceOfficesQuery = z.infer<typeof listServiceOfficesQuerySchema>;

/**
 * 結び付け待ちの理由。`receive_failed` の外は `@qaito/modules/careplan-link/pure` の `ReceivedPlanUnmatchedReason` と同じ値。
 * `receive_failed` は当たったが受け取りの口が断った（利用者が境界の外・入力が様式に合わない など）
 */
export const RECEIVED_PLAN_UNMATCHED_REASONS = [
  "invalid_key",
  "no_date",
  "office_unknown",
  "client_not_found",
  "client_ambiguous",
  "receive_failed",
] as const;

/** 行の結び付けの状態。linked = 利用者のケアプランにした / pending = 結び付け待ち */
export const receivedPlanRowLinkSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("linked"),
    clientId: z.string().uuid(),
    planId: z.string().uuid(),
    linkedAt: z.string(),
  }),
  z.object({
    status: z.literal("pending"),
    reason: z.enum(RECEIVED_PLAN_UNMATCHED_REASONS),
  }),
]);
export type ReceivedPlanRowLink = z.infer<typeof receivedPlanRowLinkSchema>;

const dateField = z.string().date().nullable().optional();

/** 受けた計画の 1 行（第1〜3表）。キーは保険者番号(6) + 被保険者番号(10)。欄の名前は居宅サービス計画書の作成と同じ */
export const receivedPlanRowSchema = z.object({
  rowNo: z.number().int().min(0),
  insurerNumber: z.string().max(20),
  insuredNumber: z.string().max(20),
  /** 第1表の作成日 */
  createdOn: dateField,
  effectiveFrom: dateField,
  effectiveUntil: dateField,
  /** 送り元の居宅介護支援事業所の番号（作った居宅を名簿から引く） */
  careOfficeNumber: z.string().max(20).nullable().optional(),
  careManagerName: z.string().max(200).nullable().optional(),
  careManagerOffice: z.string().max(200).nullable().optional(),
  clientWishes: z.string().max(5000).nullable().optional(),
  familyWishes: z.string().max(5000).nullable().optional(),
  overallPolicy: z.string().max(5000).nullable().optional(),
  lifeSupportReason: z.string().max(5000).nullable().optional(),
  needs: z.array(z.record(z.string(), z.unknown())).max(50).optional(),
  schedules: z.array(z.record(z.string(), z.unknown())).max(100).optional(),
  link: receivedPlanRowLinkSchema.optional(),
});
export type ReceivedPlanRow = z.infer<typeof receivedPlanRowSchema>;

/** `parsed_payload` の全体。`officeNumber` はファイルの受ける側（自組織）の事業所番号 */
export const receivedPlanPayloadSchema = z.object({
  officeNumber: z.string().max(20),
  rows: z.array(receivedPlanRowSchema).max(5000),
});
export type ReceivedPlanPayload = z.infer<typeof receivedPlanPayloadSchema>;

/** POST /careplan-link/files/:id/rows/:rowNo/link — 結び付け待ちの行を手で利用者に結び付ける */
export const linkReceivedPlanRowApiSchema = z.object({
  clientId: z.string().uuid(),
  /**
   * 選んだ利用者に、計画の開始日に掛かる被保険者証の登録が無く、CSV の番号と照らせないことを人が確かめた（true のときだけ結ぶ）。
   * 番号が違うときは true でも結ばない（c0 レビュー指摘 1・事業所の側の f50c44c3b と同じ形）
   */
  confirmNoInsuredNumber: z.boolean().optional(),
});
export type LinkReceivedPlanRowApi = z.infer<typeof linkReceivedPlanRowApiSchema>;

/** 入れられなかった理由 */
export const PROVIDER_PLAN_PENDING_REASONS = [
  "invalid_key",
  "client_not_found",
  "client_ambiguous",
  "not_this_facility",
  "plan_not_editable",
  "save_failed",
  "not_tried",
] as const;
export type ProviderPlanPendingReason = (typeof PROVIDER_PLAN_PENDING_REASONS)[number];

const providerPlanLineSchema = z.object({
  serviceCode: z.string().regex(/^[0-9A-Z]{6}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  unitValue: z.number().int().nullable(),
  days: z.record(z.string().regex(/^([1-9]|[12]\d|3[01])$/), z.number().int().min(1).max(99)),
});

export const providerPlanGroupLinkSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("imported"),
    clientId: z.string().uuid(),
    riyohyoMonthId: z.string().uuid(),
    importedAt: z.string(),
  }),
  z.object({
    status: z.literal("pending"),
    reason: z.enum(PROVIDER_PLAN_PENDING_REASONS),
    detail: z.string().max(100).nullable().optional(),
  }),
]);
export type ProviderPlanGroupLink = z.infer<typeof providerPlanGroupLinkSchema>;

export const providerPlanGroupSchema = z.object({
  groupNo: z.number().int().min(1),
  insurerNumber: z.string().max(20),
  insuredNumber: z.string().max(20),
  /** YYYY-MM */
  yearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  serviceOfficeNumber: z.string().max(10),
  planOfficeNumber: z.string().max(10),
  rowNos: z.array(z.number().int().min(1)).max(5000),
  lines: z.array(providerPlanLineSchema).max(200),
  link: providerPlanGroupLinkSchema,
});
export type ProviderPlanGroup = z.infer<typeof providerPlanGroupSchema>;

export const providerPlanPayloadSchema = z.object({
  kind: z.literal("provider_plan"),
  /** 取り込んだ事業所 */
  facilityId: z.string().uuid(),
  /** 自分の事業所番号（この番号の行だけを入れた） */
  officeNumbers: z.array(z.string().max(10)).max(20),
  /** ほかの事業所の行の数（入れない・数えるだけ） */
  otherOfficeRows: z.number().int().min(0),
  /** 形の違いで入れなかった行の番号 */
  skippedRowNos: z.array(z.number().int().min(1)).max(5000),
  groups: z.array(providerPlanGroupSchema).max(2000),
});
export type ProviderPlanPayload = z.infer<typeof providerPlanPayloadSchema>;

/** 1 回に出せる人数の上限（core の EXPORT_MONTH_MAX と同じ） */
export const CAREPLAN_LINK_EXPORT_MAX = 300;

/** POST /careplan-link/export — 送り先の事業所の行がある交付済みの月を、組にして出す */
export const exportCareplanLinkRiyohyoSetSchema = z.object({
  /** YYYY-MM */
  targetMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  /** 送り先の事業所（名簿の行 `tool.service_offices.id`） */
  serviceOfficeId: z.string().uuid(),
  /** 絞る利用者（省けば、その事業所の行がある月の全員） */
  clientIds: z.array(z.string().uuid()).min(1).max(CAREPLAN_LINK_EXPORT_MAX).optional(),
  /** MS932 に無い文字を置き換える 1 文字（省けば置き換えず、場所を返して止める） */
  replace: z.string().length(1).optional(),
});
export type ExportCareplanLinkRiyohyoSetInput = z.infer<typeof exportCareplanLinkRiyohyoSetSchema>;

/**
 * POST /careplan-link/export/yobo — 予防の様式（利用者基本情報・介護予防サービス・支援計画書）を 1 人分、組にして出す（便 3）。
 * 計画種類と委託の有無は様式に欄が無いので、出す人が選ぶ。
 */
export const exportCareplanLinkYoboSetSchema = z
  .object({
    /** 利用者基本情報（`client.yobo_basic_infos.id`） */
    yoboBasicInfoId: z.string().uuid().optional(),
    /** 介護予防サービス・支援計画書（`client.yobo_plans.id`） */
    yoboPlanId: z.string().uuid().optional(),
    /** 送り先の事業所（名簿の行 `tool.service_offices.id`） */
    serviceOfficeId: z.string().uuid(),
    /** 送り先のサービス種類（2 桁） */
    serviceTypeCode: z.string().regex(/^[0-9A-Z]{2}$/),
    /** 計画種類（1: 介護予防支援・2: 介護予防ケアマネジメント） */
    planKind: z.enum(["1", "2"]),
    /** 委託か */
    entrusted: z.boolean(),
    /** 送信元のサービス種類（省けば計画種類から 46 / AF） */
    fromServiceTypeCode: z.string().regex(/^[0-9A-Z]{2}$/).optional(),
    /** MS932 に無い文字を置き換える 1 文字（省けば置き換えず、場所を返して止める） */
    replace: z.string().length(1).optional(),
  })
  .refine((v) => v.yoboBasicInfoId !== undefined || v.yoboPlanId !== undefined);
export type ExportCareplanLinkYoboSetInput = z.infer<typeof exportCareplanLinkYoboSetSchema>;

/** GET /careplan-link/export/sets/:setKey — 出した組を zip で取り出す（送り先の事業所番号とサービス種類で組を決める） */
export const downloadCareplanLinkSetQuerySchema = z.object({
  partnerOfficeNumber: z.string().regex(OFFICE_NUMBER_RE),
  serviceTypeCode: z.string().regex(/^[0-9A-Z]{2}$/),
});
export type DownloadCareplanLinkSetQuery = z.infer<typeof downloadCareplanLinkSetQuerySchema>;

/** 入れられなかった理由 */
export const ACTUALS_PENDING_REASONS = [
  "invalid_key",
  "month_not_found",
  "month_ambiguous",
  "office_unknown",
  "not_written",
  "number_mismatch",
] as const;

export const actualsGroupLinkSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("imported"),
    riyohyoMonthId: z.string().uuid(),
    /** 実績を書いた行の数・当たらなかった実績の行の数 */
    lines: z.number().int().min(0),
    unmatchedLines: z.number().int().min(0),
    importedAt: z.string(),
  }),
  z.object({
    status: z.literal("pending"),
    reason: z.enum(ACTUALS_PENDING_REASONS),
    detail: z.string().max(100).nullable().optional(),
  }),
]);
export type ActualsGroupLink = z.infer<typeof actualsGroupLinkSchema>;

export const actualsGroupSchema = z.object({
  groupNo: z.number().int().min(1),
  insurerNumber: z.string().max(20),
  insuredNumber: z.string().max(20),
  /** YYYY-MM */
  yearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  /** 実績を返した事業所（項 20） */
  serviceOfficeNumber: z.string().max(10),
  planOfficeNumber: z.string().max(10),
  rowNos: z.array(z.number().int().min(1)).max(5000),
  lines: z.array(providerPlanLineSchema).max(200),
  link: actualsGroupLinkSchema,
});
export type ActualsGroup = z.infer<typeof actualsGroupSchema>;

export const actualsPayloadSchema = z.object({
  kind: z.literal("actuals"),
  /** 利用票に当てた月（組に入っている月） */
  monthIds: z.array(z.string().uuid()).max(2000),
  /** 形の違いで入れなかった行の番号 */
  skippedRowNos: z.array(z.number().int().min(1)).max(5000),
  groups: z.array(actualsGroupSchema).max(2000),
});
export type ActualsPayload = z.infer<typeof actualsPayloadSchema>;

/** POST /careplan-link/import — 事業所から返ってきた実績の CSV（staged upload・用途 careplan_link_csv）を取り込む */
export const importCareplanLinkActualsSchema = z.object({
  files: z
    .array(z.object({ staged_id: z.string().uuid(), file_name: z.string().min(1).max(200) }))
    .min(1)
    .max(20),
});
export type ImportCareplanLinkActualsInput = z.infer<typeof importCareplanLinkActualsSchema>;

/** POST /careplan-link/import/:fileId/groups/:groupNo/link — 結び付け待ちのまとまりを、選んだ利用票の月に入れる */
export const linkCareplanLinkActualsGroupSchema = z.object({
  riyohyoMonthId: z.string().uuid(),
});
export type LinkCareplanLinkActualsGroupInput = z.infer<typeof linkCareplanLinkActualsGroupSchema>;
