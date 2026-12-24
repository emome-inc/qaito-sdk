import { z } from "zod";
import { recordFacilityIdField } from "./api/record-facility";
import { ocrExtraPartsSchema } from "./ocr-images";

/** 国保連の伝送ブリッジの callback が通ったことを示す識別子（claims と riyohyo のゲートが同じ文字列を見る）。 */
export const CLAIMS_BRIDGE_PREAUTH = "claims-bridge";

/** 1 回の同期で受ける印の件数の上限（月締めの確定 1 回で数十〜数百人分）。 */
export const PROVISION_BILLING_LOCK_MAX_KEYS = 1000;

/**
 * 提供票の請求済みの印の同期（利用者 × 事業所 × 提供月）。
 * `billed = true` は印を付け、`false` は外す。同じ鍵を何度送っても結果は同じ（冪等）。
 */
export const syncProvisionBillingLocksSchema = z.object({
  keys: z
    .array(
      z.object({
        clientId: z.string().uuid(),
        facilityId: z.string().uuid(),
        yearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
        billed: z.boolean(),
      }),
    )
    .max(PROVISION_BILLING_LOCK_MAX_KEYS),
});

export type SyncProvisionBillingLocksInput = z.infer<typeof syncProvisionBillingLocksSchema>;

/** 提供票の予定の 1 行（サービス内容 × 事業所 × 提供時間）。 */
export type ProvisionPlanLine = {
  /** 既にある行の ID（新しく足した行は null） */
  lineId: string | null;
  serviceTypeCode: string | null;
  /** 6 桁（種類 2 + 項目 4）。分からなければ null */
  serviceCode: string | null;
  name: string;
  /** 'HH:MM'。月額の行は null */
  startTime: string | null;
  endTime: string | null;
  unitValue: number | null;
  /** 日 → 予定の回数（0 の日は持たない） */
  days: Record<number, number>;
};

/** 提供票の実績の 1 行（サービスコード単位。日 → 回数）。 */
export type ProvisionActualLine = {
  serviceTypeCode: string;
  /** 4 桁 */
  itemCode: string;
  name: string;
  days: Record<number, number>;
};

/**
 * サービスコード（6 桁）→ 提供月の版のマスタの単位数（決まらないコードは null）。
 * [G] マスタは claims が引く（riyohyo はマスタを持たない）。ここに無いコードはマスタで引けなかったものとして扱う。
 */
export type ProvisionMasterUnitValues = Readonly<Record<string, number | null>>;

/** 明細行の日ごとの予定・実績の回数（sparse に upsert） */
export const riyohyoLineDaysSchema = z.object({
  days: z
    .array(
      z.object({
        day: z.number().int().min(1).max(31),
        plannedCount: z.number().int().min(0).optional(),
        actualCount: z.number().int().min(0).optional(),
      }),
    )
    .max(31),
});

export const riyohyoLineSchema = z.object({
  serviceOfficeId: z.string().uuid(),
  lineNo: z.number().int().min(1).optional(),
  serviceCategory: z.enum(["kaigo_hoken", "sogo_jigyo"]),
  serviceTypeCode: z.string().max(2).nullish(),
  serviceCode: z.string().max(6).nullish(),
  serviceName: z.string().nullish(),
  startTime: z.string().nullish(),
  endTime: z.string().nullish(),
  /** 割引後単位数。 */
  unitValue: z.number().int(),
  discountRatePermille: z.number().int().nullish(),
  taisCode: z.string().max(12).nullish(),
  equipmentName: z.string().nullish(),
  actualOrigin: z.enum(["none", "internal", "imported", "manual"]).default("none"),
  extraFields: z.record(z.string(), z.unknown()).nullish(),
});
export const riyohyoLinesReplaceSchema = z.object({ lines: z.array(riyohyoLineSchema).max(500) });

export const riyohyoBeppyoSchema = z.object({
  serviceOfficeId: z.string().uuid(),
  rowNo: z.number().int().min(1).optional(),
  serviceTypeCode: z.string().max(2).nullish(),
  serviceCode: z.string().max(6).nullish(),
  serviceName: z.string().nullish(),
  unitValue: z.number().int(),
  count: z.number().int().min(0).default(0),
  unitsTotal: z.number().int().nullish(),
  benefitMgmtUnits: z.number().int().nullish(),
  typeLimitOverUnits: z.number().int().nullish(),
  typeLimitInUnits: z.number().int().nullish(),
  kubunLimitOverUnits: z.number().int().nullish(),
  kubunLimitInUnits: z.number().int().nullish(),
  isManuallyAllocated: z.boolean().default(false),
  unitPriceHundredths: z.number().int().nullish(),
  totalCostYen: z.number().int().nullish(),
  benefitRatePercent: z.number().int().nullish(),
  insuranceBenefitYen: z.number().int().nullish(),
  copayInsuredYen: z.number().int().nullish(),
  copayFullYen: z.number().int().nullish(),
  proratedDaysBits: z.string().regex(/^[01]{31}$/).nullish(),
  taisCode: z.string().max(12).nullish(),
  extraFields: z.record(z.string(), z.unknown()).nullish(),
});
export const riyohyoBeppyoReplaceSchema = z.object({ rows: z.array(riyohyoBeppyoSchema).max(500) });

export const RIYOHYO_DRAFT_SOURCES = ["plan", "previous", "contract", "blank"] as const;
export type RiyohyoDraftSource = (typeof RIYOHYO_DRAFT_SOURCES)[number];
/** まとめて起こす元（空の月をまとめて作ることはしない） */
export const RIYOHYO_BULK_DRAFT_SOURCES = ["plan", "previous", "contract"] as const;

/** まとめて起こす人数の上限（事業所の一括と同じ） */
export const RIYOHYO_DRAFT_BULK_MAX = 200;

/** 対象年月（`YYYY-MM`。`YYYY-MM-01` も受ける） */
const riyohyoYearMonth = z
  .string()
  .regex(/^\d{4}-\d{2}(-01)?$/)
  .transform((v) => v.slice(0, 7));

/** POST /care-plan/riyohyo/drafts — 利用者 1 人の月の予定を起こす（下書きの月を作る） */
export const draftRiyohyoMonthSchema = z.object({
  clientId: z.string().uuid(),
  targetMonth: riyohyoYearMonth,
  source: z.enum(RIYOHYO_DRAFT_SOURCES).default("plan"),
  /** 下書きで新しく作る月の事業所（省けば作業中の事業所 → 利用者の今の事業所）。すでにある月には使わない */
  facilityId: recordFacilityIdField,
});
export type DraftRiyohyoMonthInput = z.input<typeof draftRiyohyoMonthSchema>;

/**
 * POST /care-plan/riyohyo/drafts/bulk — まとめて起こす（1 回 200 人まで）。
 * `clientIds` か `careManagerId`（その月の担当の利用者）のどちらかが要る（無ければ手順が INVALID_INPUT）。すでに月がある人は飛ばす
 */
export const draftRiyohyoMonthsSchema = z.object({
  targetMonth: riyohyoYearMonth,
  source: z.enum(RIYOHYO_BULK_DRAFT_SOURCES).default("plan"),
  clientIds: z.array(z.string().uuid()).min(1).max(RIYOHYO_DRAFT_BULK_MAX).optional(),
  careManagerId: z.string().uuid().optional(),
  /** 新しく作る月の事業所（省けば作業中の事業所 → 利用者の今の事業所） */
  facilityId: recordFacilityIdField,
});
export type DraftRiyohyoMonthsInput = z.input<typeof draftRiyohyoMonthsSchema>;

/**
 * POST /care-plan/riyohyo/months/:id/beppyo/compute — 別表を計算する（保存しない）。
 * `basis` は予定か実績の回数。`unitPrices` は事業所（名簿の行）ごとの単価（百分の一円）で、入れた事業所はこれを使う
 */
export const computeRiyohyoBeppyoSchema = z.object({
  basis: z.enum(["planned", "actual"]).default("planned"),
  unitPrices: z.record(z.string().uuid(), z.number().int().min(1).max(99999)).optional(),
});
export type ComputeRiyohyoBeppyoInput = z.input<typeof computeRiyohyoBeppyoSchema>;

/** GET /care-plan/riyohyo/board — 月の一覧（利用者ごとの予定・実績・交付の状態） */
export const riyohyoMonthBoardQuerySchema = z.object({
  targetMonth: riyohyoYearMonth,
  careManagerId: z.string().uuid().optional(),
  /** 1 人だけ（利用者 × 月の画面） */
  clientId: z.string().uuid().optional(),
});

export const riyohyoLinkageQuerySchema = z.object({
  targetMonth: riyohyoYearMonth,
  careManagerId: z.string().uuid().optional(),
  facilityId: z.string().uuid().optional(),
  clientId: z.string().uuid().optional(),
});
/** GET /care-plan/riyohyo/planned-days — 事業所の、提供票の予定の日 */
export const riyohyoPlannedDaysQuerySchema = z.object({ targetMonth: riyohyoYearMonth, facilityId: z.string().uuid() });
export type RiyohyoLinkageQuery = z.input<typeof riyohyoLinkageQuerySchema>;
export type RiyohyoMonthBoardQuery = z.input<typeof riyohyoMonthBoardQuerySchema>;

export const riyohyoGridLineSchema = riyohyoLineSchema.extend({
  days: z
    .array(
      z.object({
        day: z.number().int().min(1).max(31),
        plannedCount: z.number().int().min(0).max(99).default(0),
        actualCount: z.number().int().min(0).max(99).default(0),
      }),
    )
    .max(31)
    .default([]),
});
export const riyohyoGridSaveSchema = z.object({ lines: z.array(riyohyoGridLineSchema).max(500) });
export type RiyohyoGridSaveInput = z.input<typeof riyohyoGridSaveSchema>;

/** 渡した方法（手渡し・郵送・FAX・連携の CSV・Qaito の中）。`client.riyohyo_deliveries.method` の CHECK と同じ */
export const RIYOHYO_DELIVERY_METHODS = ["handover", "mail", "fax", "link_csv", "internal"] as const;
export type RiyohyoDeliveryMethod = (typeof RIYOHYO_DELIVERY_METHODS)[number];

/** 渡した先（利用者へ利用票 / 事業所へ提供票） */
export const RIYOHYO_DELIVERY_RECIPIENTS = ["client", "service_office"] as const;
export type RiyohyoDeliveryRecipient = (typeof RIYOHYO_DELIVERY_RECIPIENTS)[number];

/**
 * POST /care-plan/riyohyo/months/:id/deliveries — 渡した記録を足す。
 * 事業所へ渡したときは `serviceOfficeId` が要る（利用者へのときは付けない・手順が確かめる）。版は省けば月の今の版。
 * `internal`（Qaito の中）は交付のときに自動で付く（同じ組織の事業所）が、手で足してもよい。
 */
export const recordRiyohyoDeliverySchema = z.object({
  recipientKind: z.enum(RIYOHYO_DELIVERY_RECIPIENTS),
  serviceOfficeId: z.string().uuid().optional(),
  method: z.enum(RIYOHYO_DELIVERY_METHODS),
  deliveredOn: z.string().date(),
  revision: z.number().int().min(0).optional(),
  exportFileId: z.string().uuid().optional(),
});
export type RecordRiyohyoDeliveryInput = z.input<typeof recordRiyohyoDeliverySchema>;

/** POST /care-plan/riyohyo/months/:id/actuals/import — 取り込んだ実績を、その事業所の行に入れる */
export const importRiyohyoActualsSchema = z.object({
  /** 取り込んだ授受ログ（`tool.careplan_link_files`・inbound の UPJSK で、組にこの月が入っているもの） */
  sourceFileId: z.string().uuid(),
  /** 実績を返した事業所（名簿の行）。授受ログの送り元の事業所番号と同じ番号の行 */
  serviceOfficeId: z.string().uuid(),
  lines: z
    .array(
      z.object({
        serviceCode: z.string().regex(/^[0-9A-Z]{6}$/),
        /** HH:MM（時刻の無いサービスは null） */
        startTime: z.string().regex(/^([01]\d|2[0-4]):[0-5]\d$/).nullable(),
        endTime: z.string().regex(/^([01]\d|2[0-4]):[0-5]\d$/).nullable(),
        /** 日（1〜31）→ 実績の回数（1〜99） */
        days: z.record(z.string().regex(/^([1-9]|[12]\d|3[01])$/), z.number().int().min(1).max(99)),
      }),
    )
    .min(1)
    .max(200),
});
export type ImportRiyohyoActualsInput = z.input<typeof importRiyohyoActualsSchema>;

/** GET /careplan-link/service-offices/national — 全国の事業所マスタを探す（名前・ふりがな・事業所番号） */
export const searchNationalServiceOfficesQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});
export type SearchNationalServiceOfficesQuery = z.input<typeof searchNationalServiceOfficesQuerySchema>;

/** POST /careplan-link/service-offices/import-national — 全国の事業所マスタの 1 行を名簿に足す（同じ番号があればそれを返す） */
export const importServiceOfficeFromNationalSchema = z.object({
  eefulFacilityId: z.number().int().positive(),
});
export type ImportServiceOfficeFromNationalInput = z.input<typeof importServiceOfficeFromNationalSchema>;

/** 読み取れる種類（事業所の側の提供票の読み取りと同じ） */
export const RETURNED_OCR_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"] as const;

/**
 * POST /care-plan/riyohyo/months/:id/returned-sheet/analyze — 事業所から返ってきた提供票（画像 / PDF）を読み取り、
 * 実績の下書きを返す（書かない）。保存は画面が確かめてから、利用者 × 月の画面の保存（saveRiyohyoMonthGrid）で。
 */
export const analyzeReturnedProvisionSheetSchema = z.object({
  base64_content: z.string().min(1),
  mime_type: z.enum(RETURNED_OCR_MIME_TYPES),
  /** 写真を上から帯に分けた続き（`./ocr-images`） */
  extra_parts: ocrExtraPartsSchema.optional(),
  /** 事業所番号で当たらなかったときの事業所（名簿の行・画面で選ぶ） */
  service_office_id: z.string().uuid().optional(),
});
export type AnalyzeReturnedProvisionSheetBody = z.infer<typeof analyzeReturnedProvisionSheetSchema>;

/** まとめて出す帳票: 利用票（第 6 表）/ 利用票別表 / 提供票（第 7 表・事業所ごと） */
export const RIYOHYO_PRINT_KINDS = ["riyohyo", "riyohyo_beppyo", "provision"] as const;
export type RiyohyoPrintKind = (typeof RIYOHYO_PRINT_KINDS)[number];

/** 1 回にまとめて出す月（利用者）の上限。提供票は月 × 事業所なので、シートはこれより多くなる */
export const RIYOHYO_PRINT_MAX = 50;

/**
 * GET /care-plan/riyohyo/print — 月の利用票・別表・提供票を 1 つの Excel にまとめる（1 人 1 シート・提供票は事業所ごと）。
 * `careManagerId` で担当ケアマネの利用者、`facilityId` でその事業所の行がある月（提供票はその事業所の分だけ）、
 * `clientId` で 1 人に絞る。対象が上限を超えたら断る（絞ってもらう）。
 */
export const riyohyoPrintQuerySchema = z.object({
  targetMonth: riyohyoYearMonth,
  kind: z.enum(RIYOHYO_PRINT_KINDS),
  careManagerId: z.string().uuid().optional(),
  facilityId: z.string().uuid().optional(),
  clientId: z.string().uuid().optional(),
});
export type RiyohyoPrintQuery = z.input<typeof riyohyoPrintQuerySchema>;
