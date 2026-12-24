import { SERVICE_CATEGORIES, SERVICE_TYPE_CODES, type ServiceCategory, type ServiceTypeRef } from "./__generated__/keys";
import { SERVICE_KINDS, SERVICE_TYPE_ROWS, type ServiceKind } from "./__generated__/service-types";

export * from "./__generated__/keys";
export * from "./__generated__/service-types";

/** サービス種類の 1 行（出どころの列は DB だけに持つ）。 */
export type ServiceTypeRow = (typeof SERVICE_TYPE_ROWS)[number];

/** 請求が計算する（billing = supported）行。障害福祉の系統（shogai_tsusho）は請求が対応しないので入らない。 */
type BilledServiceTypeRow = Extract<ServiceTypeRow, { billing: "supported" }>;
/** 請求が計算するサービス種類のコード。 */
export type BilledServiceTypeCode = BilledServiceTypeRow["code"];
/** 請求が計算する系統（claims の PROFILES のキー）。 */
export type BilledServiceKind = BilledServiceTypeRow["serviceKind"];

/**
 * その区分の加算が市町村ごとに違うか。総合事業は加算の有無・単位・要件を市町村が決める
 * （介護保険法施行規則 第140条の63の2・国の告示は目安）。行ごとではなく区分の性質なので、区分から導く。
 */
export function additionsVaryByMunicipality(serviceCategory: ServiceCategory | string): boolean {
  return serviceCategory === "sogo_jigyo";
}

/** 区分の値か。 */
export function isServiceCategory(value: unknown): value is ServiceCategory {
  return typeof value === "string" && (SERVICE_CATEGORIES as readonly string[]).includes(value);
}

/** サービスの系統の値か。 */
export function isServiceKind(value: unknown): value is ServiceKind {
  return typeof value === "string" && (SERVICE_KINDS as readonly string[]).includes(value);
}

/** 区分とコードの組が、固定マスタにあるサービス種類か（期間は見ない）。 */
export function isServiceTypeRef(serviceCategory: unknown, code: unknown): boolean {
  if (!isServiceCategory(serviceCategory) || typeof code !== "string") return false;
  return (SERVICE_TYPE_CODES[serviceCategory] as readonly string[]).includes(code);
}

/** 区分とコードの組を型つきで作る。固定マスタに無ければ null（黙って近いものにしない・原則 h）。 */
export function toServiceTypeRef(serviceCategory: unknown, code: unknown): ServiceTypeRef | null {
  return isServiceTypeRef(serviceCategory, code) ? ({ serviceCategory, code } as ServiceTypeRef) : null;
}

const ROWS: readonly ServiceTypeRow[] = SERVICE_TYPE_ROWS;

/**
 * 介護保険法の区分（介護保険・総合事業）か。障害福祉と医療保険の訪問看護は、介護保険と別の制度なので入らない（障害福祉は 22 などコードも重なる）。
 * 介護の請求・届出・集計に入れてよいかは、「障害福祉でない」でなく、これで見る。
 */
export function isKaigoOrSogoCategory(serviceCategory: string | null | undefined): boolean {
  return serviceCategory === "kaigo_hoken" || serviceCategory === "sogo_jigyo";
}

/** 介護保険・総合事業の行か（ほかの区分はコードが重なるので、区分を持たない列からは引かない）。 */
export function isKaigoOrSogo(row: ServiceTypeRow): boolean {
  return isKaigoOrSogoCategory(row.serviceCategory);
}

/**
 * 医療保険の訪問看護の指定（健康保険法の指定訪問看護事業者）の組。M6 は Qaito の決め（M = 医療・6 = 点数表の番号）で、ほかの制度のコードと重ならない。
 * M6 を持つのは指定の行・届出の行と、その写し（主の指定が医療の事業所の種類）だけ。訪問・予定・契約・記録の行は 13・63 のまま（保険の別は区分）
 */
export const IRYO_HOMON_KANGO = { serviceCategory: "iryo_hoken", serviceTypeCode: "M6" } as const;

/** 医療保険の訪問看護の指定か（介護保険の 13・63 は入らない）。 */
export function isIryoHomonKango(d: { readonly serviceCategory: string; readonly serviceTypeCode: string | null }): boolean {
  return d.serviceCategory === IRYO_HOMON_KANGO.serviceCategory && d.serviceTypeCode === IRYO_HOMON_KANGO.serviceTypeCode;
}

/**
 * 事業所の主の種類 → 訪問・予定・契約・記録の行に書く種類。医療保険の指定の M6 だけを 13 にし、ほかはそのまま（区分は変えない）。
 * 事業所の種類を行に写す・行の種類から系統や名前を引く所は、必ずこれを通す（指定と行で種類が分かれるのはここだけ）
 */
export function recordServiceTypeCodeOf(facilityServiceTypeCode: string): string;
export function recordServiceTypeCodeOf(facilityServiceTypeCode: string | null | undefined): string | null;
export function recordServiceTypeCodeOf(facilityServiceTypeCode: string | null | undefined): string | null {
  return facilityServiceTypeCode === IRYO_HOMON_KANGO.serviceTypeCode ? "13" : (facilityServiceTypeCode ?? null);
}

/** 区分とコードで 1 行を引く。無ければ null。 */
export function findServiceType(serviceCategory: string, code: string): ServiceTypeRow | null {
  return ROWS.find((r) => r.serviceCategory === serviceCategory && r.code === code) ?? null;
}

/**
 * 介護保険・総合事業のコードで 1 行を引く（この 2 つの区分の中ではコードが重ならない）。
 * 区分を持たない列（請求の明細の種類・提供票の行）から引くときに使う。障害福祉の行は引かない。
 */
export function findKaigoServiceType(code: string | null | undefined): ServiceTypeRow | null {
  if (!code) return null;
  return ROWS.find((r) => r.code === code && isKaigoOrSogo(r)) ?? null;
}

/** 介護保険・総合事業のコードの正式な名前。知らないコードは null。 */
export function serviceTypeName(code: string | null | undefined): string | null {
  return findKaigoServiceType(code)?.name ?? null;
}

/** 介護保険・総合事業のコードのサービスの系統。知らないコード・請求が対応しない種類は null。 */
export function serviceKindOfCode(code: string | null | undefined): ServiceKind | null {
  return findKaigoServiceType(code)?.serviceKind ?? null;
}

/** 系統に入るコード（区分 → 並び）。 */
export function serviceTypeCodesOfKind(kind: ServiceKind): readonly string[] {
  return ROWS.filter((r) => r.serviceKind === kind).map((r) => r.code);
}

/** 系統と給付の区分（要介護 kaigo / 要支援 yobo など）からコードを 1 つ引く。無い・2 つ以上なら null（黙って選ばない）。 */
export function serviceTypeCodeOfKind(kind: ServiceKind, benefit: ServiceTypeRow["benefit"]): string | null {
  const hits = ROWS.filter((r) => r.serviceKind === kind && r.benefit === benefit);
  return hits.length === 1 ? hits[0]!.code : null;
}

/** その日に記録・請求で使えるか（valid_from 〜 valid_to）。日付は YYYY-MM-DD。 */
export function isUsableOn(row: ServiceTypeRow, date: string): boolean {
  return row.validFrom <= date && (row.validTo === null || date <= row.validTo);
}

/** その日に新しく選べるか（selectable の行だけ・valid_from 〜 selectable_until。無ければ valid_to）。日付は YYYY-MM-DD。 */
export function isSelectableOn(row: ServiceTypeRow, date: string): boolean {
  const until = row.selectableUntil ?? row.validTo;
  return row.selectable && row.validFrom <= date && (until === null || date <= until);
}

/** サービス種類コードを「13（訪問看護）」の形にする。名前が無いコードはコードだけ。 */
export function serviceTypeCodeLabel(code: string): string {
  const name = serviceTypeName(code);
  return name ? `${code}（${name}）` : code;
}

/** 請求が計算する（billing = supported）行。請求の設定の上書きの選択肢などに使う。 */
export function billedServiceTypeRows(): readonly ServiceTypeRow[] {
  return ROWS.filter((r) => r.billing === "supported");
}

export function serviceTypeChoiceProblem(
  next: { serviceCategory: string; code: string | null },
  current: { serviceCategory: string | null; code: string | null } | null,
  asOf: string,
): "unknown" | "not_selectable" | null {
  if (next.code === null) return null;
  if (current && current.code === next.code && current.serviceCategory === next.serviceCategory) return null;
  const row = findServiceType(next.serviceCategory, next.code);
  if (!row) return "unknown";
  return isSelectableOn(row, asOf) ? null : "not_selectable";
}

export function canBePrimaryServiceType(serviceCategory: string, code: string): boolean {
  if (serviceCategory !== "shogai_fukushi") return true;
  const row = findServiceType(serviceCategory, code);
  return !row || row.serviceKind !== null;
}

/** 共生型の通所介護のもとになる障害福祉の指定。国のコード表の減算の行（15・78 の sub_kyoseigata）の attrs.kyosei_office と同じ値 */
export type KyoseiOffice = "seikatsu_kaigo" | "jiritsu_kunren" | "jido_hattatsu" | "hokago_day";

const KYOSEI_OFFICE_BY_TYPE: Readonly<Record<string, KyoseiOffice>> = {
  "22": "seikatsu_kaigo",
  "41": "jiritsu_kunren",
  "42": "jiritsu_kunren",
  "61": "jido_hattatsu",
  "63": "hokago_day",
};

/** その指定が共生型の通所介護のもとになれるか。なれない種類は null */
export function kyoseiOfficeOf(serviceCategory: string, code: string): KyoseiOffice | null {
  return serviceCategory === "shogai_fukushi" ? (KYOSEI_OFFICE_BY_TYPE[code] ?? null) : null;
}
