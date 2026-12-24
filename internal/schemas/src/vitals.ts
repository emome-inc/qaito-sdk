import { z } from "zod";
import { partialForUpdate } from "./partial-for-update";
import { recordServiceCategoryValues } from "./shared-options";
import { NOT_DONE_REASON_KEYS } from "./regulatory/__generated__/keys";

export const VITAL_INPUT_RANGES = {
  tempCelsius: { min: 34, max: 42 },
  bpSystolic: { min: 50, max: 250 },
  bpDiastolic: { min: 30, max: 150 },
  pulse: { min: 20, max: 250 },
  /** SpO2（%）。90% 未満が再検の基準（`care-record/pure/vital-abnormal.ts`）。 */
  spo2: { min: 50, max: 100 },
  weightKg: { min: 10, max: 200 },
  bloodGlucose: { min: 20, max: 600 },
  respiratoryRate: { min: 1, max: 100 },
} as const;

/** 血糖値を測った時。DB の CHECK（`client.vitals.blood_glucose_timing`）と同じ 4 値。 */
export const bloodGlucoseTimingValues = ["fasting", "before_meal", "after_meal", "random"] as const;
export type BloodGlucoseTiming = (typeof bloodGlucoseTimingValues)[number];
/** DB の text 列（CHECK で 4 値に絞ってある）を型に絞る。想定外の値は null。 */
export function toBloodGlucoseTiming(v: unknown): BloodGlucoseTiming | null {
  return bloodGlucoseTimingValues.find((t) => t === v) ?? null;
}

const R = VITAL_INPUT_RANGES;

export const vitalSourceValues = ["measured", "transcribed", "device"] as const;
export type VitalSource = (typeof vitalSourceValues)[number];
/** 人が入れられる出どころ。 */
export const humanVitalSourceValues = ["measured", "transcribed"] as const;
/** DB の text 列を型に絞る。想定外の値は measured（列の既定値）。 */
export function toVitalSource(v: unknown): VitalSource {
  return vitalSourceValues.find((s) => s === v) ?? "measured";
}
/** 機器の計測の重複の歯止め（`client.vitals.external_id`）。腕時計は `MAC:BpiTimestamp`。 */
export const vitalExternalIdSchema = z.string().min(1).max(100);

const vitalContent = z.object({
  clientId: z.string().uuid("clientId は UUID 形式です"),
  facilityId: z.string().uuid("facilityId は UUID 形式です").optional().nullable(),
  staffId: z.string().uuid("staffId は UUID 形式です").optional().nullable(),
  source: z.enum(humanVitalSourceValues).default("measured"),
  sourceNote: z.string().max(500).optional().nullable(),
  serviceDate: z.string().date("serviceDate は YYYY-MM-DD 形式です"),
  recordedAt: z.string().datetime({ offset: true }).optional(),

  serviceCategory: z.enum(recordServiceCategoryValues).default("kaigo_hoken"),
  serviceTypeCode: z.string().max(2, "serviceTypeCode は 2 文字以内です").optional(),

  bpSystolic: z.number().int().min(R.bpSystolic.min).max(R.bpSystolic.max).optional().nullable(),
  bpDiastolic: z.number().int().min(R.bpDiastolic.min).max(R.bpDiastolic.max).optional().nullable(),
  pulse: z.number().int().min(R.pulse.min).max(R.pulse.max).optional().nullable(),
  respiratoryRate: z.number().int().min(R.respiratoryRate.min).max(R.respiratoryRate.max).optional().nullable(),
  tempCelsius: z
    .union([z.string(), z.number()])
    .transform((v) => (v === "" || v === null ? null : Number(v)))
    .pipe(z.number().min(R.tempCelsius.min).max(R.tempCelsius.max).nullable())
    .optional()
    .nullable(),
  spo2: z.number().int().min(R.spo2.min).max(R.spo2.max).optional().nullable(),
  weightKg: z
    .union([z.string(), z.number()])
    .transform((v) => (v === "" || v === null ? null : Number(v)))
    .pipe(z.number().min(R.weightKg.min).max(R.weightKg.max).nullable())
    .optional()
    .nullable(),
  weightIntentConfirmed: z.boolean().optional(),
  bloodGlucose: z.number().int().min(R.bloodGlucose.min).max(R.bloodGlucose.max).optional().nullable(),
  bloodGlucoseTiming: z.enum(bloodGlucoseTimingValues).optional().nullable(),

  arrhythmia: z.boolean().optional().nullable(),
  lungAdventitious: z.boolean().optional().nullable(),
  lungAdventitiousNote: z.string().trim().max(100).optional().nullable(),
  unmeasuredItems: z.array(z.enum(["tempCelsius", "bp", "pulse", "respiratoryRate", "spo2"])).max(5).optional(),
  memo: z.string().max(2000).optional().nullable(),

  notDoneReason: z.enum(NOT_DONE_REASON_KEYS).optional().nullable(),
});

/** 「実施できず」の行に測った値が入っていないか（入っていれば保存しない）。 */
export function vitalNotDoneConflict(v: {
  notDoneReason?: string | null;
  bpSystolic?: number | null;
  bpDiastolic?: number | null;
  pulse?: number | null;
  respiratoryRate?: number | null;
  tempCelsius?: number | null;
  spo2?: number | null;
  bloodGlucose?: number | null;
  weightKg?: number | null;
}): boolean {
  if (!v.notDoneReason) return false;
  return [v.bpSystolic, v.bpDiastolic, v.pulse, v.respiratoryRate, v.tempCelsius, v.spo2, v.bloodGlucose, v.weightKg].some(
    (x) => x !== null && x !== undefined,
  );
}

/** 「意向を確かめた」の行に体重か「実施できず」が入っていないか（入っていれば保存しない。DB の CHECK と同じ決め） */
export function weightIntentConflict(v: { weightIntentConfirmed?: boolean | null; weightKg?: number | string | null; notDoneReason?: string | null }): boolean {
  return v.weightIntentConfirmed === true && ((v.weightKg !== null && v.weightKg !== undefined) || !!v.notDoneReason);
}

export function checkVitalObservations(v: { unmeasuredItems?: string[]; lungAdventitious?: boolean | null; lungAdventitiousNote?: string | null; [key: string]: unknown }, ctx: z.RefinementCtx) {
  if (v.lungAdventitiousNote && v.lungAdventitious !== true)
    ctx.addIssue({ code: "custom", path: ["lungAdventitiousNote"], message: "副雑音の内容は「あり」の場合に入力してください" });
  for (const key of v.unmeasuredItems ?? []) {
    const keys = key === "bp" ? ["bpSystolic", "bpDiastolic"] : [key];
    if (keys.some(k => v[k] != null)) ctx.addIssue({ code: "custom", path: [key], message: "測定不可の項目には測定値を入力できません" });
  }
}
export const createVitalSchema = vitalContent.superRefine(checkVitalObservations);
export type CreateVitalInput = z.infer<typeof createVitalSchema>;

export const createDeviceVitalSchema = vitalContent.extend({
  source: z.literal("device"),
  externalId: vitalExternalIdSchema,
}).superRefine(checkVitalObservations);
export type CreateDeviceVitalInput = z.infer<typeof createDeviceVitalSchema>;

export const updateVitalSchema = partialForUpdate(
  vitalContent.omit({ clientId: true }),
).superRefine((value, ctx) => checkVitalObservations({ ...value, lungAdventitious: value.lungAdventitious === undefined && value.lungAdventitiousNote ? true : value.lungAdventitious }, ctx));

/** 入力値の範囲は updateVitalSchema で検査済み。保存済みの値とは項目間の整合性だけ照合する。 */
export const vitalObservationStateSchema = z.looseObject({
  unmeasuredItems: z.array(z.string()).optional(),
  lungAdventitious: z.boolean().nullish(),
  lungAdventitiousNote: z.string().nullish(),
}).superRefine(checkVitalObservations);

export type UpdateVitalInput = z.infer<typeof updateVitalSchema>;

export const vitalIdParam = z.object({
  clientId: z.string().uuid("clientId は UUID 形式です"),
  id: z.string().uuid("id は UUID 形式です"),
});

export const listVitalsQuery = z.object({
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  limit: z.coerce.number().int().min(1).max(365).optional(),
});

export type ListVitalsQuery = z.infer<typeof listVitalsQuery>;

/** 月ごとの体重の推移の期間（既定 12 か月・今月まで）。 */
export const WEIGHT_TREND_DEFAULT_MONTHS = 12;
export const WEIGHT_TREND_MAX_MONTHS = 24;
export const clientWeightTrendQuery = z.object({
  months: z.coerce.number().int().min(1).max(WEIGHT_TREND_MAX_MONTHS).optional(),
  /** 終わりの月（YYYY-MM・省略 = 今月） */
  to: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "to は YYYY-MM 形式です").optional(),
});
export type ClientWeightTrendQuery = z.infer<typeof clientWeightTrendQuery>;

export const listVitalsAcrossClientsQuery = z.object({
  clientId: z.string().uuid().optional(),
  facilityId: z.string().uuid().optional(),
  /** 単日で絞る（YYYY-MM-DD） */
  serviceDate: z.string().date().optional(),
  dateFrom: z.string().date().optional(),
  dateTo: z.string().date().optional(),
  /** この体温以上だけ返す（発熱者の抽出。例: 37.5） */
  minTemperature: z.coerce.number().min(30).max(45).optional(),
  /** この体温以下だけ返す */
  maxTemperature: z.coerce.number().min(30).max(45).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export type ListVitalsAcrossClientsQuery = z.infer<typeof listVitalsAcrossClientsQuery>;
