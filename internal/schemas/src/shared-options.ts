
import { jstToday } from "./jst";
import {
  IRYO_HOMON_KANGO,
  SERVICE_KINDS,
  SERVICE_TYPE_CODES_BY_KIND,
  SERVICE_TYPE_ROWS,
  isKaigoOrSogoCategory,
  isSelectableOn,
  type ServiceCategory,
  type ServiceKind,
} from "./regulatory";

export const prefectureOptions = [
  "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
  "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県",
  "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県",
  "岐阜県", "静岡県", "愛知県", "三重県",
  "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県",
  "鳥取県", "島根県", "岡山県", "広島県", "山口県",
  "徳島県", "香川県", "愛媛県", "高知県",
  "福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県",
] as const;

export const careLevelOptions = [
  { value: "support_1", label: "要支援1" },
  { value: "support_2", label: "要支援2" },
  { value: "care_1", label: "要介護1" },
  { value: "care_2", label: "要介護2" },
  { value: "care_3", label: "要介護3" },
  { value: "care_4", label: "要介護4" },
  { value: "care_5", label: "要介護5" },
  { value: "jigyo_taisho", label: "事業対象者" },
] as const;

export const serviceCategoryOptions = [
  { value: "kaigo_hoken", label: "介護保険" },
  { value: "shogai_fukushi", label: "障害福祉" },
  { value: "sogo_jigyo", label: "総合事業" },
] as const;

export const serviceCategoryValues = [
  "kaigo_hoken",
  "shogai_fukushi",
  "sogo_jigyo",
] as const;

export const recordServiceCategoryValues = [...serviceCategoryValues, "iryo_hoken"] as const;

/** 事業所の指定サービスの区分。契約・認定の区分に、医療保険（健康保険法の訪問看護）を足したもの */
export const facilityServiceCategoryOptions = [...serviceCategoryOptions, { value: "iryo_hoken", label: "医療保険" }] as const;
export const facilityServiceCategoryValues = [...serviceCategoryValues, "iryo_hoken"] as const;

/** 事業所の登録で選べるサービス種別（区分ごと）。`asOf` は YYYY-MM-DD（JST の業務日）。 */
export function serviceTypeCodeOptionsAsOf(
  asOf: string,
): readonly { value: string; label: string; category: ServiceCategory }[] {
  return SERVICE_TYPE_ROWS.filter((r) => isSelectableOn(r, asOf)).map((r) => ({
    value: r.code,
    label: r.name,
    category: r.serviceCategory,
  }));
}

/**
 * 選べるサービス種別のうち、介護保険・総合事業（このプロセスを読み込んだ日の JST の業務日の時点）。ケアプランの種別など、
 * 区分を持たずにコードだけで選ぶ所が使う。障害福祉はコードが介護保険と重なる（22 など）ので入れない（区分つきは `serviceTypeCodeOptionsAsOf`）
 */
export const serviceTypeCodeOptions = serviceTypeCodeOptionsAsOf(jstToday()).filter((o) => isKaigoOrSogoCategory(o.category));

/**
 * 要介護度コード → 和文ラベル（例: care_3 → 要介護3）。
 * 旧データの数値のみ（"3" 等）は care_n として解決する。未知値はそのまま返す。
 * 表示側でローカルに Record を再定義しない（careLevelOptions が SoT）。
 */
export function careLevelLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  const hit = careLevelOptions.find((o) => o.value === value);
  if (hit) return hit.label;
  if (/^[1-5]$/.test(value)) {
    return careLevelOptions.find((o) => o.value === `care_${value}`)?.label ?? value;
  }
  return value;
}

/** 種類（請求の系統）のうち、ある制度区分のコード。並びは固定マスタの並び */
function codesOfKindIn(kind: ServiceKind, category: ServiceCategory): readonly string[] {
  return SERVICE_TYPE_ROWS.filter((r) => r.serviceKind === kind && r.serviceCategory === category).map((r) => r.code);
}

/** 訪問看護のサービス種類（訪問・予定・契約・記録の行）。医療保険の訪問も 13・63 で持つ（保険の別は区分）。事業所の種類は `isNursingFacilityType` で見る */
export const NURSING_SERVICE_TYPE_CODES = SERVICE_TYPE_CODES_BY_KIND.homon_kango;
export function isNursingServiceType(code: string | null | undefined): boolean {
  return NURSING_SERVICE_TYPE_CODES.some((value) => value === code);
}

/** 事業所の主の種類が訪問看護か（13・63 と、医療保険の指定だけの事業所の M6）。行の種類は `isNursingServiceType` で見る */
export const NURSING_FACILITY_TYPE_CODES: readonly string[] = [...NURSING_SERVICE_TYPE_CODES, IRYO_HOMON_KANGO.serviceTypeCode];
export function isNursingFacilityType(code: string | null | undefined): boolean {
  return NURSING_FACILITY_TYPE_CODES.some((value) => value === code);
}

export const KYOTAKU_SERVICE_TYPE_CODES = SERVICE_TYPE_CODES_BY_KIND.kyotaku_shien;
export function isKyotakuServiceType(code: string | null | undefined): boolean {
  return KYOTAKU_SERVICE_TYPE_CODES.some((value) => value === code);
}

/** 居宅の事業所か。障害福祉の 43・46（就労移行支援・就労継続支援 B 型）とコードが重なるので、区分も見る */
export function isKyotakuOffice(facility: { readonly serviceCategory: string; readonly serviceTypeCode: string | null }): boolean {
  return facility.serviceCategory === "kaigo_hoken" && isKyotakuServiceType(facility.serviceTypeCode);
}

/** 通所介護（15）・地域密着型通所介護（78）。総合事業の通所型（A5・A6）は含まない */
export const TSUSHO_KAIGO_SERVICE_TYPE_CODES: readonly string[] = codesOfKindIn("tsusho_kaigo", "kaigo_hoken");
export function isTsushoKaigoServiceType(code: string | null | undefined): boolean {
  return TSUSHO_KAIGO_SERVICE_TYPE_CODES.some((value) => value === code);
}

/** 総合事業の通所型（独自 A5・通所型 A6） */
export const SOGO_TSUSHO_SERVICE_TYPE_CODES: readonly string[] = codesOfKindIn("tsusho_kaigo", "sogo_jigyo");

export const SERVICE_TYPE_FAMILIES: readonly (readonly string[])[] = SERVICE_KINDS.filter((kind) => kind !== "shogai_tsusho" && kind !== "iryo_homon_kango").map((kind) => SERVICE_TYPE_CODES_BY_KIND[kind]);

/** コード → 同じ組の種類（知らない・無いなら undefined） */
export function serviceTypeFamilyOf(code: string | null | undefined): readonly string[] | undefined {
  return code ? SERVICE_TYPE_FAMILIES.find((f) => f.includes(code)) : undefined;
}

/** 通所系（通所介護・地域密着・総合事業の通所型）か */
export function isTsushoFamilyServiceType(code: string | null | undefined): boolean {
  return isTsushoKaigoServiceType(code) || SOGO_TSUSHO_SERVICE_TYPE_CODES.some((value) => value === code);
}
