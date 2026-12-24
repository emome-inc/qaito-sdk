import { z } from "zod";
import {
  insuranceRegistrationInputSchema,
  copayCertificateInputSchema,
  kohiCertificateInputSchema,
} from "../claims";
import { partialForUpdate } from "../partial-for-update";

/** POST /client/clients/:client_id/registrations */
export const createInsuranceRegistrationApiSchema = insuranceRegistrationInputSchema;
export type CreateInsuranceRegistrationApi = typeof createInsuranceRegistrationApiSchema._output;

/** PATCH /client/clients/:client_id/registrations/:registration_id（部分更新＝期間の訂正） */
export const updateInsuranceRegistrationApiSchema = insuranceRegistrationInputSchema.partial();
export type UpdateInsuranceRegistrationApi = typeof updateInsuranceRegistrationApiSchema._output;

/** POST /client/clients/:client_id/copay-certificates */
export const createCopayCertificateApiSchema = copayCertificateInputSchema;
export type CreateCopayCertificateApi = typeof createCopayCertificateApiSchema._output;

/** PATCH /client/clients/:client_id/copay-certificates/:copay_certificate_id */
export const updateCopayCertificateApiSchema = copayCertificateInputSchema.partial();
export type UpdateCopayCertificateApi = typeof updateCopayCertificateApiSchema._output;

/** POST /client/clients/:client_id/kohi-certificates */
export const createKohiCertificateApiSchema = kohiCertificateInputSchema;
export type CreateKohiCertificateApi = typeof createKohiCertificateApiSchema._output;

/** PATCH /client/clients/:client_id/kohi-certificates/:kohi_certificate_id */
export const updateKohiCertificateApiSchema = partialForUpdate(kohiCertificateInputSchema);
export type UpdateKohiCertificateApi = typeof updateKohiCertificateApiSchema._output;

/**
 * GET /client/clients/:client_id/registrations/current・GET /client/registrations/current・
 * GET /client/clients/:client_id/certifications/current クエリ。
 * `as_of`（YYYY-MM-DD）時点で有効な保険証・介護認定を返す。未指定は業務日（JST）の今日。
 */
export const currentInsuranceQueryApiSchema = z.object({
  as_of: z.string().date().optional(),
});
export type CurrentInsuranceQueryApi = z.infer<typeof currentInsuranceQueryApiSchema>;

/** GET /client/certificates クエリ（証・資格の一覧。`facility_id` は画面の絞り込みで、認可の境界ではない）。 */
export const clientCertListQueryApiSchema = z.object({
  facility_id: z.string().uuid().optional(),
});
export type ClientCertListQueryApi = z.infer<typeof clientCertListQueryApiSchema>;

import { iryoHokenRegistrationInputSchema } from "../claims";
export const createIryoHokenRegistrationApiSchema = iryoHokenRegistrationInputSchema;
export const updateIryoHokenRegistrationApiSchema = partialForUpdate(iryoHokenRegistrationInputSchema);
import { iryoLimitCertificateInputSchema } from "../claims";
export const createIryoLimitCertificateApiSchema = iryoLimitCertificateInputSchema;
export const updateIryoLimitCertificateApiSchema = partialForUpdate(iryoLimitCertificateInputSchema);
export const iryoConditionKindLabels = {
  "24h_taisei": "24時間対応体制の同意", multi_staff_visit: "複数名訪問の同意",
  renkei_shido: "在宅患者連携指導の同意", iryo_joho_renkei: "医療情報連携の同意",
  psychiatric_multi_visit: "精神科複数回訪問の対象",
  tokubetsu_chiiki_home: "自宅が特別地域",
  multi_staff_physical: "身体的理由により複数名の訪問が必要", multi_staff_violence: "暴力行為等により複数名の訪問が必要",
} as const;
export const iryoConditionRequiresConsent = (kind: unknown) => ["24h_taisei", "multi_staff_visit", "renkei_shido", "iryo_joho_renkei"].includes(String(kind));
export const iryoConditionFieldsSchema = z.object({
  facilityId: z.string().uuid(),
  kind: z.enum(Object.keys(iryoConditionKindLabels) as [keyof typeof iryoConditionKindLabels, ...(keyof typeof iryoConditionKindLabels)[]]),
  oneWayMinutes: z.number().int().min(0).max(1440).nullish(),
  consentOn: z.string().date().nullish(), documentGivenOn: z.string().date().nullish(),
  otherStationCheckedOn: z.string().date().nullish(), confirmedOn: z.string().date().nullish(),
  validFrom: z.string().date(), validUntil: z.string().date().nullish(), note: z.string().max(1000).nullish(),
});
export const createIryoClientConditionApiSchema = iryoConditionFieldsSchema.refine(
  r => !iryoConditionRequiresConsent(r.kind) || Boolean(r.consentOn), { path: ["consentOn"], message: "同意日が必要です" },
).refine(r => r.oneWayMinutes == null || r.kind === "tokubetsu_chiiki_home", {path: ["oneWayMinutes"]});
export const updateIryoClientConditionApiSchema = partialForUpdate(iryoConditionFieldsSchema.omit({ facilityId: true, kind: true }));

/** 死亡場所（recordClientDeathSchema の deceasedPlace の値と表示名・顧客管理の本人の「亡くなった日」の節） */
export const deceasedPlaceOptions = [
  { value: "home", label: "自宅" },
  { value: "facility", label: "施設等" },
  { value: "hospital", label: "病院" },
  { value: "clinic", label: "診療所" },
  { value: "other", label: "その他" },
] as const;

/**
 * 場所が「施設等」のときの種別。コードは訪問看護の記録条件仕様（令和8年8月版）別表16 の場所コード。
 * 保存するのは表示名（`deceased_facility_kind` は文字の列）。
 */
export const deceasedFacilityKindOptions = [
  { code: "16", label: "介護老人福祉施設（特別養護老人ホーム）" },
  { code: "14", label: "認知症対応型グループホーム" },
  { code: "15", label: "特定施設" },
  { code: "17", label: "有料老人ホーム（特定施設を除く）" },
  { code: "18", label: "サービス付き高齢者向け住宅" },
  { code: "12", label: "小規模多機能型居宅介護" },
  { code: "13", label: "複合型サービス" },
  { code: "11", label: "社会福祉施設・身体障害者施設" },
] as const;
/** 看取り介護加算等の有無でターミナルケア療養費が分かれる施設（保発0305第19号 第8の3「特別養護老人ホーム等」） */
export const END_OF_LIFE_FACILITY_CODES: ReadonlySet<string> = new Set(["14", "15", "16"]);
export const deceasedFacilityCode = (label: string | null | undefined): string | null =>
  deceasedFacilityKindOptions.find((o) => o.label === label?.trim())?.code ?? null;
/** 亡くなった場所の場所コード（別表16）。施設等の種別が決まらなければ null */
export function deceasedPlaceCode(place: string | null | undefined, facilityKind: string | null | undefined): string | null {
  if (place === "facility") return deceasedFacilityCode(facilityKind);
  return { home: "01", hospital: "31", clinic: "32", other: "99" }[place ?? ""] ?? null;
}

export const recordClientDeathSchema = z.object({
  deceasedAt: z.string().date(), deceasedTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).nullish(),
  deceasedPlace: z.enum(["home", "facility", "hospital", "clinic", "other"]),
  /** 施設等のときは種別（deceasedFacilityKindOptions の label）、その他のときは場所の名前 */
  deceasedFacilityKind: z.string().trim().min(1).max(100).nullish(),
}).refine(r => r.deceasedPlace === "facility" || r.deceasedPlace === "other" || !r.deceasedFacilityKind, {path:["deceasedFacilityKind"]});

export const stationAdditionLabels = {
  emergency: "緊急時訪問看護", special_management: "特別管理", terminal: "ターミナルケア",
  kaigo_renkei: "看護・介護職員連携強化", discharge_guidance: "退院時共同指導", "24h_taisei": "24時間対応体制", discharge_support: "退院支援指導",
  information_provision: "情報提供療養費", care_staff_coordination: "看護・介護職員連携強化",
} as const;
const stationAdditions = z.enum(Object.keys(stationAdditionLabels) as [keyof typeof stationAdditionLabels, ...(keyof typeof stationAdditionLabels)[]]);
const stationFields = z.object({
  facilityId: z.string().uuid(), stationName: z.string().trim().min(1).max(200),
  iryoStationCode: z.string().regex(/^[0-9]{7}$/).nullish(),
  iryoPrefectureCode: z.string().regex(/^(0[1-9]|[1-3][0-9]|4[0-7])$/).nullish(),
  stationAddress: z.string().trim().max(200).nullish(),
  stationOfficeNumber: z.string().regex(/^\d{10}$/).nullish(), insurance: z.enum(["kaigo", "iryo", "both"]),
  ptWeekdays: z.record(z.string().regex(/^[1-7]$/), z.number().int().min(0).max(72)).default({}),
  claimedAdditions: z.array(stationAdditions).default([]), note: z.string().max(1000).nullish(),
  validFrom: z.string().date(), validUntil: z.string().date().nullish(),
});
export const createOtherStationUsageApiSchema = stationFields.refine(v => !v.validUntil || v.validUntil >= v.validFrom);
export const updateOtherStationUsageApiSchema = partialForUpdate(stationFields.omit({ facilityId: true }));
/**
 * 住所地特例の対象者が入所（居）する施設の所在する市町村の保険者番号と、その期間。
 * 様式第二・第七の「住所地特例」の欄（インタフェース仕様書 居宅編の明細情報（住所地特例）レコードの施設所在保険者番号・6 桁）。
 */
export const addressExceptionRegistrationInputSchema = z.object({
  facilityInsurerNumber: z.string().regex(/^[0-9]{6}$/, "施設所在保険者番号は 6 桁の数字です"),
  facilityName: z.string().trim().min(1).max(200).optional().nullable(),
  validFrom: z.string().date("validFrom は YYYY-MM-DD 形式です"),
  validUntil: z.string().date().optional().nullable(),
});
/** POST /client/clients/:client_id/address-exception-registrations */
export const createAddressExceptionRegistrationApiSchema = addressExceptionRegistrationInputSchema;
export type CreateAddressExceptionRegistrationApi = typeof createAddressExceptionRegistrationApiSchema._output;
/** PATCH /client/clients/:client_id/address-exception-registrations/:address_exception_registration_id */
export const updateAddressExceptionRegistrationApiSchema = addressExceptionRegistrationInputSchema.partial();
export type UpdateAddressExceptionRegistrationApi = typeof updateAddressExceptionRegistrationApiSchema._output;

/** 利用者負担段階（第 1 段階・第 2 段階・第 3 段階①・第 3 段階②）。`client.burden_limit_certificates.burden_stage` の CHECK と同じ */
export const burdenStageValues = ["1", "2", "3a", "3b"] as const;
export type BurdenStage = (typeof burdenStageValues)[number];

/**
 * 負担限度額認定（短期入所を利用票に載せるときの負担の計算の材料）。
 * 限度額は証に書いてある 1 日あたりの額（円）。居住費は使う部屋の種類の額を入れる。
 */
export const burdenLimitCertificateInputSchema = z.object({
  burdenStage: z.enum(burdenStageValues),
  foodLimitYen: z.number().int().min(0).max(100000).optional().nullable(),
  residenceLimitYen: z.number().int().min(0).max(100000).optional().nullable(),
  validFrom: z.string().date("validFrom は YYYY-MM-DD 形式です"),
  validUntil: z.string().date().optional().nullable(),
});
/** POST /client/clients/:client_id/burden-limit-certificates */
export const createBurdenLimitCertificateApiSchema = burdenLimitCertificateInputSchema;
export type CreateBurdenLimitCertificateApi = typeof createBurdenLimitCertificateApiSchema._output;
/** PATCH /client/clients/:client_id/burden-limit-certificates/:burden_limit_certificate_id */
export const updateBurdenLimitCertificateApiSchema = burdenLimitCertificateInputSchema.partial();
export type UpdateBurdenLimitCertificateApi = typeof updateBurdenLimitCertificateApiSchema._output;

/** 利用者負担段階の表示名 */
export const burdenStageLabels: Readonly<Record<BurdenStage, string>> = {
  "1": "第1段階",
  "2": "第2段階",
  "3a": "第3段階①",
  "3b": "第3段階②",
};
