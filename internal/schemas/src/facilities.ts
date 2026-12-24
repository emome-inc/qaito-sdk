import { isOfficeNumber, normalizeOfficeNumber, OFFICE_NUMBER_MESSAGE } from "./office-number";
import { z } from "zod";
import { serviceTypeCodeOptions } from "./shared-options";
import { SERVICE_TYPE_ROWS, findKaigoServiceType, isKaigoOrSogo } from "./regulatory";

const KAIGO_SOGO_ROWS = SERVICE_TYPE_ROWS.filter(isKaigoOrSogo);

export const serviceTypeLabelToCode: Record<string, string> = Object.fromEntries(
  KAIGO_SOGO_ROWS.map((r) => [r.name, r.code]),
);

export const serviceTypeCodeToLabel: Record<string, string> = Object.fromEntries(
  KAIGO_SOGO_ROWS.map((r) => [r.code, r.name]),
);

/**
 * フォーム送信値（日本語ラベル または 2 桁コード）を DB の service_type_code に変換する。
 * - 2 文字以下の文字列はコードとみなし、固定マスタ（介護保険・総合事業）にあればそのまま返す
 * - 日本語ラベルはコードに変換する
 * - 変換不能（未知のラベル/コード）は null を返す（呼び出し側で 400 を返すこと）
 * 新しく選べるか（適用期間）はここでは見ない（選択肢は serviceTypeCodeOptions が今日の時点で絞る）。
 */
export function toServiceTypeCode(value: string): string | null {
  if (!value) return null;
  if (value.length <= 2) return findKaigoServiceType(value) ? value : null;
  return serviceTypeLabelToCode[value] ?? null;
}

/**
 * DB の service_type_code（2 桁コード）を表示用ラベルに変換する。
 * 未知コードはコードをそのまま返す（表示崩れを防ぐ）。
 */
export function fromServiceTypeCode(code: string | null): string {
  if (!code) return "";
  return serviceTypeCodeToLabel[code] ?? code;
}

export const serviceTypeOptions = serviceTypeCodeOptions.map((o) => ({
  value: o.value,
  label: o.label,
}));

export const serviceTypes = serviceTypeCodeOptions.map((o) => o.label) as unknown as readonly string[];

export { OFFICE_NUMBER_MESSAGE };
export const SERVICE_TYPE_CODE_MESSAGE = "サービス種別が不正です";
/** 区分とサービス種別の組が制度の一覧に無い（障害福祉の区分で介護保険のコードを送った、など） */
export const SERVICE_TYPE_PAIR_MESSAGE = "選んだ区分にこのサービス種別はありません";
/** 今は新しく選べないサービス種別（廃止・新しい指定の停止・施行前）。保存済みの値はそのまま残せる */
export const SERVICE_TYPE_NOT_SELECTABLE_MESSAGE = "このサービス種別は今は新しく選べません";

/** 拠点の区分。service = 事業所（指定サービスを持つ）/ non_service = 本社・本部など（持たない）。名前は @qaito/vocabulary の FACILITIES_MESSAGES */
export const FACILITY_SITE_KINDS = ["service", "non_service"] as const;
export type FacilitySiteKind = (typeof FACILITY_SITE_KINDS)[number];

/** 指定の別。standard = 通常 / minashi = みなし指定 / kyosei = 共生型 / kijun_gaito = 基準該当 */
export const FACILITY_DESIGNATION_KINDS = ["standard", "minashi", "kyosei", "kijun_gaito"] as const;
export type FacilityDesignationKind = (typeof FACILITY_DESIGNATION_KINDS)[number];

export const officeNumberFieldSchema = z
  .string()
  .transform((v) => normalizeOfficeNumber(v) || null)
  .refine((v) => v === null || isOfficeNumber(v), {
    message: OFFICE_NUMBER_MESSAGE,
  });

export const serviceTypeCodeFieldSchema = z
  .string()
  .refine((v) => v.trim() === "" || toServiceTypeCode(v.trim()) !== null, {
    message: SERVICE_TYPE_CODE_MESSAGE,
  })
  .transform((v) => {
    const t = v.trim();
    return t === "" ? null : toServiceTypeCode(t);
  });

export const createFacilitySchema = z.object({
  office_number: officeNumberFieldSchema.optional(),
  name: z.string().min(1, "事業所名は必須です"),
  name_kana: z.string().optional(),
  service_type_code: z.string().optional(),
  service_category: z.string().optional(),
  postal_code: z.string().optional(),
  prefecture: z.string().optional(),
  city: z.string().optional(),
  address_line: z.string().optional(),
  latitude: z.union([z.literal(""), z.coerce.number().min(-90).max(90)]).optional(),
  longitude: z.union([z.literal(""), z.coerce.number().min(-180).max(180)]).optional(),
  phone: z.string().optional(),
  fax: z.string().optional(),
  memo: z.string().optional(),
  company_id: z.string().uuid().optional(),
  site_kind: z.enum(FACILITY_SITE_KINDS).optional(),
  capacity: z.union([z.literal(""), z.coerce.number().int().min(1).max(32767)]).optional(),
});

export const updateFacilitySchema = createFacilitySchema.partial();

export const EEFUL_OVERLAY_FIELDS = [
  "facility_name",
  "facility_kana",
  "service_type",
  "prefecture_name",
  "city_name",
  "address",
  "address_detail",
  "phone_number",
  "fax_number",
  "operator_name",
  "available_days",
  "available_days_detail",
  "max_capacity",
  "url",
  "latitude",
  "longitude",
] as const;

export type EefulOverlayField = (typeof EEFUL_OVERLAY_FIELDS)[number];

export type EefulOverlayValues = Partial<
  Record<EefulOverlayField, string | number | null | undefined>
>;

export function composeEefulOverlayFields<T extends EefulOverlayValues>(
  mirror: T,
  overlay: EefulOverlayValues | null | undefined,
): { values: T; overriddenFields: EefulOverlayField[] } {
  if (!overlay) return { values: { ...mirror }, overriddenFields: [] };

  const values = { ...mirror };
  const overriddenFields: EefulOverlayField[] = [];
  for (const field of EEFUL_OVERLAY_FIELDS) {
    if (!(field in mirror)) continue;
    const v = overlay[field];
    if (v === null || v === undefined) continue;
    (values as EefulOverlayValues)[field] = v;
    overriddenFields.push(field);
  }
  return { values, overriddenFields };
}

export const WORKING_FACILITY_HEADER = "x-qaito-facility-id";
