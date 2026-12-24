import { iryoKohiRuleInputShape } from "./iryo-kohi-rule";
import { isOfficeNumber } from "./office-number";
import { isJpHoliday } from "./jp-holidays";
import { z } from "zod";
import { medicalDeductionClassValues } from "./claims-masters";
import { recordFacilityIdField } from "./api/record-facility";
import { jstToday } from "./jst";
import { ocrExtraPartsSchema } from "./ocr-images";
import { serviceKindOfCode } from "./regulatory";
import { isNursingServiceType } from "./shared-options";
import { SHOGAI_SEIKATSU_KAIGO, shogaiFilingGroups, shogaiFilingInfo, type ShogaiFilingInfo } from "./shogai-filings";
import { SHOGU_EXCLUSIVE_SET, shoguFilingGroups, shoguFilingGroupsFor, shoguFilingInfo } from "./shogu-filings";

export const statementStatuses = [
  "draft",
  "validated",
  "needs_fix",
  "confirmed",
  "exported",
  "submitted",
  "accepted",
  "paid",
  "assessed",
  "held",
  "returned",
  "kago_pending",
  "voided",
  "void",
] as const;
export type StatementStatus = (typeof statementStatuses)[number];

export const manualStatementStatuses = [
  "submitted",
  "accepted",
  "paid",
  "assessed",
  "held",
  "returned",
  "kago_pending",
  "voided",
] as const;
export type ManualStatementStatus = (typeof manualStatementStatuses)[number];

export const billingBatchStatuses = ["open", "locked", "exported", "submitted", "void"] as const;
export type BillingBatchStatus = (typeof billingBatchStatuses)[number];

export const userInvoiceStatuses = ["draft", "issued", "superseded", "void"] as const;
export type UserInvoiceStatus = (typeof userInvoiceStatuses)[number];

export const benefitCategories = ["kaigo", "yobo", "sogo"] as const;
export type BenefitCategory = (typeof benefitCategories)[number];

export const careLevels = [
  "support1",
  "support2",
  "care1",
  "care2",
  "care3",
  "care4",
  "care5",
] as const;
export type CareLevel = (typeof careLevels)[number];

/**
 * 要介護状態区分コード（数字 2 桁・国保連 共通編 項番14）。12 要支援1・13 要支援2・21〜25 要介護1〜5。
 * 利用票の月（`riyohyo_months.care_level_code`）と国保連の CSV が使う。写しの正はここ 1 か所
 * （claims の `claims-csv/forms/_codes.ts` の同じ表は、あとでここを読むように付け替える）。
 */
export const CARE_LEVEL_CODE_BY_LEVEL: Readonly<Record<CareLevel, string>> = {
  support1: "12",
  support2: "13",
  care1: "21",
  care2: "22",
  care3: "23",
  care4: "24",
  care5: "25",
};

/** 総合事業の「事業対象者」の区分コード（06） */
export const JIGYO_TAISHO_CARE_LEVEL_CODE = "06";

/** 区分（`care1` など）→ 2 桁のコード。知らない値は null */
export function careLevelCodeOf(level: string | null | undefined): string | null {
  if (!level) return null;
  return (CARE_LEVEL_CODE_BY_LEVEL as Record<string, string>)[level] ?? null;
}

/** 2 桁のコード → 区分（`care1` など）。事業対象者（06）・知らない値は null */
export function careLevelOfCode(code: string | null | undefined): CareLevel | null {
  if (!code) return null;
  for (const [level, c] of Object.entries(CARE_LEVEL_CODE_BY_LEVEL)) if (c === code) return level as CareLevel;
  return null;
}

export const scaleClasses = ["normal", "large1", "large2"] as const;
export type ScaleClass = (typeof scaleClasses)[number];

export const scaleClassificationInputMethods = ["manual", "exception"] as const;
export type ScaleClassificationInputMethod = (typeof scaleClassificationInputMethods)[number];

export const designationKinds = ["honai", "minashi"] as const;
export type DesignationKind = (typeof designationKinds)[number];

export const regionGradeOverrides = ["1", "2", "3", "4", "5", "6", "7", "other"] as const;
export type RegionGradeOverride = (typeof regionGradeOverrides)[number];

/** user_invoice_lines.kind（U2/U3/U4 の 3 系統行と、障害福祉サービスの利用者負担） */
export const userInvoiceLineKinds = ["insurance_copay", "over_limit", "self_pay", "disability_copay"] as const;
export type UserInvoiceLineKind = (typeof userInvoiceLineKinds)[number];

/** user_invoice_lines.tax_class */
export const taxClasses = ["taxable", "nontaxable"] as const;
export type TaxClass = (typeof taxClasses)[number];

/** user_payments.method（U8/D2） */
export const userPaymentMethods = ["cash", "transfer", "direct_debit"] as const;
export type UserPaymentMethod = (typeof userPaymentMethods)[number];

/** copay_certificates.copay_ratio（本人負担割合） */
export const copayRatios = [1, 2, 3] as const;
export type CopayRatio = (typeof copayRatios)[number];

export const additionGroups = [
  "iryo_psychiatric",
  "iryo_psychiatric_multi_visit",
  "iryo_kinou_kyoka_1",
  "iryo_kinou_kyoka_2",
  "iryo_kinou_kyoka_3",
  "iryo_kinou_kyoka_4",
  "iryo_24h_i",
  "iryo_24h_ro",
  "iryo_special_management",
  "iryo_dx",
  "iryo_base_up_1",
  "iryo_base_up_2",
  "bath_assist_1",
  "bath_assist_2",
  "chuujuudo_care",
  "lifestyle_counselor",
  "kobetsu_kunren_1_i",
  "kobetsu_kunren_1_ro",
  "kobetsu_kunren_2",
  "service_taisei_kyoka_1",
  "service_taisei_kyoka_2",
  "service_taisei_kyoka_3",
  "dementia_care",
  "young_dementia",
  "adl_maintenance_1",
  "adl_maintenance_2",
  "nutrition_assessment",
  "nutrition_improvement",
  "oral_function_1",
  "oral_function_2",
  "oral_nutrition_screening_1",
  "oral_nutrition_screening_2",
  "kagaku_kaigo_suishin",
  "life_function_link",
  "life_function_link_2",
  "extension",
  "kansen_saigai_3pct",
  "ittaiteki_service",
  "kango_emergency_1",
  "kango_emergency_2",
  "kango_special_management",
  "kango_specialist_management",
  "kango_terminal",
  "kango_remote_death",
  "kango_system_strength_1",
  "kango_system_strength_2",
  "kango_system_strength_yobo",
  "kango_oral_link",
  "tokubetsu_chiiki",
  "chusankan_shokibo",
  "kyotaku_tokutei_1",
  "kyotaku_tokutei_2",
  "kyotaku_tokutei_3",
  "kyotaku_tokutei_a",
  "kyotaku_iryo_kaigo_renkei",
  "kyotaku_base_2",
  "kyotaku_terminal",
] as const;
export type AdditionGroup = (typeof additionGroups)[number];

/** 加算グループ 1 件の表示情報（表示名 + その群が算定しうるサービスコード）。 */
export type AdditionGroupInfo = {
  /** 同じ事業所で算定期間を重ねられない択一の届出。 */
  exclusiveSet?: string;
  /** 届出と利用者ごとの算定条件を区別するための説明。 */
  filingDescription?: string;
  /** 届出を保存できるが、請求の自動判定には未対応のサービス種類。itemCodes に架空の対応を足さない。 */
  filingOnlyServiceTypes?: readonly string[];
  /** 画面表示名（届出設定・記録分析など全画面で共通に使う唯一の日本語ラベル） */
  label: string;
  /**
   * **サービス種別（6 桁コードの先頭 2 桁）ごと**の、その群の judge が計上しうるサービスコード。
   *
   * 同じ加算でも種別ごとにコード・単位数・算定単位が違う（例 栄養改善: 15 = 155605 per_time 200/回、
   * 16 = 165605 per_time 200/回、66 = 665003 **per_month** 200/月）。ここを 1 種別分しか持たないと
   * 「15 のコードを 16/66 でも使う」= マスタ不在で加算が丸ごと取り逃し、または誤った単位数での請求になる。
   * **キーが無い種別 = その種別ではこの群を算定しない**（judge が行を作らない）。
   *
   * 値の SoT は engine 側の各 judge の `ADDITION_CODES`（群 × 種別）。
   */
  itemCodesByServiceType: Readonly<Record<string, readonly string[]>>;
  /**
   * 全種別を通じてその群の judge が計上しうるサービスコード（= itemCodesByServiceType の和集合）。
   * `itemCodesByServiceType` から**機械生成**する（カタログ内で二重管理しない）。
   *
   * **単位数はここに持たない**（単位数の正は `tool.service_codes.unit_value` — 改定で動くものをコードに焼かない）。
   */
  itemCodes: readonly string[];
};

const ADDITION_GROUP_CATALOG_SOURCE: Record<AdditionGroup, Omit<AdditionGroupInfo, "itemCodes">> = {
  iryo_psychiatric: { label: "精神科訪問看護基本療養費", itemCodesByServiceType: { iryo: [] } },
  iryo_psychiatric_multi_visit: { label: "精神科複数回訪問加算", itemCodesByServiceType: { iryo: [] } },
  iryo_kinou_kyoka_1: { label: "機能強化型訪問看護管理療養費1", itemCodesByServiceType: { iryo: [] }, exclusiveSet: "iryo_kinou_kyoka" },
  iryo_kinou_kyoka_2: { label: "機能強化型訪問看護管理療養費2", itemCodesByServiceType: { iryo: [] }, exclusiveSet: "iryo_kinou_kyoka" },
  iryo_kinou_kyoka_3: { label: "機能強化型訪問看護管理療養費3", itemCodesByServiceType: { iryo: [] }, exclusiveSet: "iryo_kinou_kyoka" },
  iryo_kinou_kyoka_4: { label: "機能強化型訪問看護管理療養費4", itemCodesByServiceType: { iryo: [] }, exclusiveSet: "iryo_kinou_kyoka" },
  iryo_24h_i: { label: "24時間対応体制加算（イ）", itemCodesByServiceType: { iryo: [] }, exclusiveSet: "iryo_24h" },
  iryo_24h_ro: { label: "24時間対応体制加算（ロ）", itemCodesByServiceType: { iryo: [] }, exclusiveSet: "iryo_24h" },
  iryo_special_management: { label: "特別管理加算", itemCodesByServiceType: { iryo: [] } },
  iryo_dx: { label: "訪問看護医療DX情報活用加算", itemCodesByServiceType: { iryo: [] } },
  iryo_base_up_1: { label: "訪問看護ベースアップ評価料（Ⅰ）", itemCodesByServiceType: { iryo: [] } },
  iryo_base_up_2: { label: "訪問看護ベースアップ評価料（Ⅱ）", itemCodesByServiceType: { iryo: [] } },
  bath_assist_1: { label: "入浴介助加算(Ⅰ)", itemCodesByServiceType: { "15": ["155301"], "78": ["785301"], "16": ["165301"] } },
  bath_assist_2: { label: "入浴介助加算(Ⅱ)", itemCodesByServiceType: { "15": ["155303"], "78": ["785303"], "16": ["165303"] } },
  chuujuudo_care: { label: "中重度者ケア体制加算", itemCodesByServiceType: { "15": ["155306"], "78": ["785306"], "16": ["165614"] } },
  lifestyle_counselor: { label: "生活相談員配置等加算", itemCodesByServiceType: { "15": ["156350"], "78": ["786350"] } },
  kobetsu_kunren_1_i: { label: "個別機能訓練加算(Ⅰ)イ", itemCodesByServiceType: { "15": ["155051"], "78": ["785051"] } },
  kobetsu_kunren_1_ro: { label: "個別機能訓練加算(Ⅰ)ロ", itemCodesByServiceType: { "15": ["155053"], "78": ["785053"] } },
  kobetsu_kunren_2: { label: "個別機能訓練加算(Ⅱ)", itemCodesByServiceType: { "15": ["155052"], "78": ["785052"] } },
  service_taisei_kyoka_1: {
    label: "サービス提供体制強化加算(Ⅰ)",
    itemCodesByServiceType: { "13": ["136103"], "63": ["636102"], "15": ["156099"], "78": ["786099"], "16": ["166099"], "A6": ["A66011", "A66012"] },
  },
  service_taisei_kyoka_2: {
    label: "サービス提供体制強化加算(Ⅱ)",
    itemCodesByServiceType: { "13": ["136101"], "63": ["636101"], "15": ["156100"], "78": ["786100"], "16": ["166100"], "A6": ["A66107", "A66108"] },
  },
  service_taisei_kyoka_3: {
    label: "サービス提供体制強化加算(Ⅲ)",
    itemCodesByServiceType: { "15": ["156102"], "78": ["786102"], "16": ["166102"], "A6": ["A66103", "A66104"] },
  },
  dementia_care: { label: "認知症加算", itemCodesByServiceType: { "15": ["155305"], "78": ["785305"] } },
  young_dementia: { label: "若年性認知症利用者受入加算", itemCodesByServiceType: { "15": ["156109"], "78": ["786109"], "A6": ["A66109"] } },
  adl_maintenance_1: { label: "ADL維持等加算(Ⅰ)", itemCodesByServiceType: { "15": ["156338"], "78": ["786338"] } },
  adl_maintenance_2: { label: "ADL維持等加算(Ⅱ)", itemCodesByServiceType: { "15": ["156339"], "78": ["786339"] } },
  nutrition_assessment: {
    label: "栄養アセスメント加算",
    itemCodesByServiceType: { "15": ["156116"], "78": ["786116"], "16": ["166116"], "66": ["666116"], "A6": ["A66116"] },
  },
  nutrition_improvement: {
    label: "栄養改善加算",
    itemCodesByServiceType: { "15": ["155605"], "78": ["785605"], "16": ["165605"], "66": ["665003"], "A6": ["A65003"] },
  },
  oral_function_1: {
    label: "口腔機能向上加算(Ⅰ)",
    itemCodesByServiceType: { "15": ["155606"], "78": ["785606"], "16": ["165606"], "66": ["665004"], "A6": ["A65004"] },
  },
  oral_function_2: {
    label: "口腔機能向上加算(Ⅱ)",
    itemCodesByServiceType: { "15": ["155608"], "78": ["785608"], "66": ["665010"], "A6": ["A65011"] },
  },
  oral_nutrition_screening_1: {
    label: "口腔・栄養スクリーニング加算(Ⅰ)",
    itemCodesByServiceType: { "15": ["156202"], "16": ["166202"], "66": ["666202"], "78": ["786202"], "A6": ["A66200"] },
  },
  oral_nutrition_screening_2: {
    label: "口腔・栄養スクリーニング加算(Ⅱ)",
    itemCodesByServiceType: { "15": ["156201"], "16": ["166201"], "66": ["666201"], "78": ["786201"], "A6": ["A66201"] },
  },
  kagaku_kaigo_suishin: {
    label: "科学的介護推進体制加算",
    itemCodesByServiceType: { "15": ["156361"], "78": ["786361"], "16": ["166361"], "66": ["666361"], "A6": ["A66311"] },
  },
  extension: {
    label: "延長加算",
    itemCodesByServiceType: { "15": ["156601", "156602", "156603", "156604", "156605"], "78": ["786601", "786602", "786603", "786604", "786605"] },
  },
  kansen_saigai_3pct: {
    label: "感染症・災害の3%加算",
    filingDescription: "感染症や災害（厚生労働省が事務連絡で知らせたもの）で、月の利用延人員数が前年度の月平均より 5% 以上減ったときの届出です。算定できるのは 3 か月までです。延長が認められたときは、いまの届出を終わらせて、延長の分を新しく登録します。5% 以上減っていない月があれば、その翌月で終わらせます。",
    itemCodesByServiceType: { "15": ["156600"], "78": ["786600"] },
  },
  life_function_link: {
    exclusiveSet: "life_function_link",
    label: "生活機能向上連携加算(Ⅰ)",
    itemCodesByServiceType: { "15": ["154001"], "78": ["784001"], "A6": ["A64001"] },
  },
  life_function_link_2: {
    exclusiveSet: "life_function_link",
    label: "生活機能向上連携加算(Ⅱ)",
    itemCodesByServiceType: { "15": ["154002", "154003"], "78": ["784002", "784003"], "A6": ["A64002"] },
  },
  ittaiteki_service: { label: "一体的サービス提供加算", itemCodesByServiceType: { "66": ["666360"], "A6": ["A66310"] } },
  kango_emergency_1: { exclusiveSet: "kango_emergency", label: "緊急時（介護予防）訪問看護加算(Ⅰ)", filingDescription: "介護保険の24時間の連絡・緊急対応の体制です。利用者への算定には別途同意・契約等の条件が必要です。医療保険の24時間対応体制加算とは別です。", itemCodesByServiceType: { "13": ["133001"], "63": ["633001"] } },
  kango_emergency_2: { exclusiveSet: "kango_emergency", label: "緊急時（介護予防）訪問看護加算(Ⅱ)", filingDescription: "介護保険の24時間の連絡・緊急対応の体制です。利用者への算定には別途同意・契約等の条件が必要です。医療保険の24時間対応体制加算とは別です。", itemCodesByServiceType: { "13": ["133100"], "63": ["633100"] } },
  kango_special_management: { label: "特別管理体制（特別管理加算Ⅰ・Ⅱ）", filingDescription: "介護保険の特別管理加算Ⅰ・Ⅱに共通する事業所の体制です。Ⅰ・Ⅱは利用者の状態で判定し、同じ体制を区分ごとに重複登録しません。", itemCodesByServiceType: { "13": ["134000", "134001"], "63": ["634000", "634001"] } },
  kango_specialist_management: { label: "専門管理加算", itemCodesByServiceType: {}, filingOnlyServiceTypes: ["13", "63"] },
  kango_terminal: { label: "ターミナルケア体制（ターミナルケア加算）", itemCodesByServiceType: { "13": ["137000"] } },
  kango_remote_death: { label: "遠隔死亡診断補助加算", itemCodesByServiceType: {}, filingOnlyServiceTypes: ["13"] },
  kango_system_strength_1: { exclusiveSet: "kango_system_strength", label: "看護体制強化加算(Ⅰ)", itemCodesByServiceType: { "13": ["134010"] } },
  kango_system_strength_2: { exclusiveSet: "kango_system_strength", label: "看護体制強化加算(Ⅱ)", itemCodesByServiceType: { "13": ["134005"] } },
  kango_system_strength_yobo: { label: "介護予防訪問看護の看護体制強化加算", itemCodesByServiceType: { "63": ["634005"] } },
  kango_oral_link: { label: "口腔連携強化加算", itemCodesByServiceType: {}, filingOnlyServiceTypes: ["13", "63"] },
  tokubetsu_chiiki: { label: "特別地域加算", itemCodesByServiceType: {} },
  chusankan_shokibo: { label: "中山間地域等における小規模事業所加算", itemCodesByServiceType: {} },
  kyotaku_tokutei_1: {
    exclusiveSet: "kyotaku_tokutei",
    label: "特定事業所加算(Ⅰ)（居宅介護支援）",
    filingDescription: "主任介護支援専門員 2 人以上・常勤の介護支援専門員 3 人以上・24 時間の連絡体制・要介護 3〜5 の利用者が 4 割以上などの要件を満たして届け出た事業所です。",
    itemCodesByServiceType: { "43": ["434002"] },
  },
  kyotaku_tokutei_2: {
    exclusiveSet: "kyotaku_tokutei",
    label: "特定事業所加算(Ⅱ)（居宅介護支援）",
    filingDescription: "主任介護支援専門員 1 人以上・常勤の介護支援専門員 3 人以上・24 時間の連絡体制などの要件を満たして届け出た事業所です。",
    itemCodesByServiceType: { "43": ["434003"] },
  },
  kyotaku_tokutei_3: {
    exclusiveSet: "kyotaku_tokutei",
    label: "特定事業所加算(Ⅲ)（居宅介護支援）",
    filingDescription: "主任介護支援専門員 1 人以上・常勤の介護支援専門員 2 人以上・24 時間の連絡体制などの要件を満たして届け出た事業所です。",
    itemCodesByServiceType: { "43": ["434004"] },
  },
  kyotaku_tokutei_a: {
    exclusiveSet: "kyotaku_tokutei",
    label: "特定事業所加算(A)（居宅介護支援）",
    filingDescription: "主任介護支援専門員 1 人以上・常勤の介護支援専門員 1 人以上（他の事業所との連携で 24 時間の連絡体制）などの要件を満たして届け出た事業所です。",
    itemCodesByServiceType: { "43": ["434006"] },
  },
  kyotaku_iryo_kaigo_renkei: {
    label: "特定事業所医療介護連携加算（居宅介護支援）",
    filingDescription: "前々年度 3 月〜前年度 2 月に、退院・退所で病院等と連携した回数が 35 回以上・ターミナルケアマネジメント加算の算定が 15 回以上で、特定事業所加算(Ⅰ)〜(Ⅲ)を算定している事業所です。実績は加算の表で数えて見せます。",
    itemCodesByServiceType: { "43": ["434005"] },
  },
  kyotaku_base_2: {
    label: "居宅介護支援費(Ⅱ)（居宅介護支援）",
    filingDescription: "ケアプランデータ連携システムを使い、事務職員を置いている事業所の届出です。",
    itemCodesByServiceType: {},
    filingOnlyServiceTypes: ["43"],
  },
  kyotaku_terminal: {
    label: "ターミナルケアマネジメント加算（居宅介護支援）",
    filingDescription: "24 時間連絡がとれ、必要なときに居宅介護支援を行える体制の届出です。利用者ごとの算定は別に確かめます。",
    itemCodesByServiceType: {},
    filingOnlyServiceTypes: ["43"],
  },
};

/** 種別軸の宣言から和集合（`itemCodes`）を機械生成する（カタログ内での二重管理を作らない）。 */
function withUnionItemCodes(info: Omit<AdditionGroupInfo, "itemCodes">): AdditionGroupInfo {
  const itemCodes: string[] = [];
  for (const codes of Object.values(info.itemCodesByServiceType)) {
    for (const code of codes) if (!itemCodes.includes(code)) itemCodes.push(code);
  }
  return { ...info, itemCodes };
}

export const ADDITION_GROUP_CATALOG: Record<AdditionGroup, AdditionGroupInfo> = (() => {
  const out = {} as Record<AdditionGroup, AdditionGroupInfo>;
  for (const group of additionGroups) out[group] = withUnionItemCodes(ADDITION_GROUP_CATALOG_SOURCE[group]);
  return out;
})();

/** DB 由来の string を安全にラベル変換（未知値はそのまま返す）。 */
export function additionGroupLabel(slug: string): string {
  return (ADDITION_GROUP_CATALOG as Record<string, AdditionGroupInfo | undefined>)[slug]?.label ?? shogaiFilingInfo(slug)?.label ?? shoguFilingInfo(slug)?.label ?? slug;
}

/** 提供年月・請求年月（'YYYY-MM'）。DB は day=01 の date 列だが入力は月粒度で受ける */
export const yearMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "YYYY-MM 形式で入力してください");

export const claimsFacilityMonthQuerySchema = z.object({ year_month: yearMonthSchema });

export const claimsAdditionGapsQuerySchema = z.object({
  year_month: yearMonthSchema,
  service_type_code: z.string().regex(/^[0-9A-Z]{2}$/),
});
export type ClaimsAdditionGapsQuery = z.infer<typeof claimsAdditionGapsQuerySchema>;
/** ok = その月の明細に、その加算の行が 1 行でもある / ng = 明細はあるが 0 行 / not_computed = その月の明細がまだ無い */
export type ClaimsAdditionGapStatus = "ok" | "ng" | "not_computed";
/**
 * 加算が付かなかった理由の種類（請求の計算が、加算ごとに残した指摘から引く）。
 * 言い方は `@qaito/vocabulary` が持つ（画面に rule_id を出さない）
 */
export type ClaimsAdditionReasonKind =
  /** 条件はそろっているが、届出が無い */
  | "not_filed"
  /** 実施の記録が無い・足りない項目がある */
  | "record_missing"
  /** 記録はあるが、計画書が無い */
  | "plan_missing"
  /** 記録はあるが、実施者・内容・情報の提供が要件に合わない */
  | "requirement_not_met"
  /** LIFE の提出の記録が無い */
  | "life_not_submitted"
  /** 同時に取れないほかの加算を算定した */
  | "exclusive"
  /** ほかの加算との重なりで、下の区分にしたか、算定しなかった */
  | "downgraded"
  /** 宿泊した日とその翌日のため、その日は付けない */
  | "overnight_stay";
export type ClaimsAdditionReason = {
  rule_id: string;
  kind: ClaimsAdditionReasonKind;
  /** その理由に当たった利用者の数（同じ人は 1 回） */
  client_count: number;
};
export type ClaimsAdditionGap = {
  /** 固定マスタの加算のキー（事業所管理の加算の表の行と同じ） */
  addition_group_key: string;
  status: ClaimsAdditionGapStatus;
  /** ほかの加算と同時に取れずに落とした・区分を落としたときの、請求の指摘の rule_id（I-EXCL-*・I-TIER-*） */
  dropped_by: string[];
  /** 付かなかった理由と人数。付いた人がいる加算（ok）でも、付かなかった人がいれば入る */
  reasons: ClaimsAdditionReason[];
};
/** その月の明細に付いた減算（減算ごとの人数と単位数） */
export type ClaimsBilledSubtraction = {
  /** 固定マスタの減算のキー */
  addition_group_key: string;
  /**
   * billed = 付いた人がいる / not_billed = 計算した結果 0 人 / not_computed = その月・その種類の明細がまだ無い（0 人ではない） /
   * unsupported = この口では分からない（通所介護・地域密着型通所介護・総合事業の通所型のほかの種類）
   */
  status: "billed" | "not_billed" | "not_computed" | "unsupported";
  /** 付いた利用者の数（同じ人は 1 回）。分からないときは null */
  client_count: number | null;
  /** 減った単位数の合計（マイナス）。基本のコードに減算が含まれるもの（定員超過・人員欠如・2〜3 時間）と、分からないときは null */
  total_units: number | null;
};
export type ClaimsAdditionGaps = {
  facility_id: string;
  service_type_code: string;
  year_month: string;
  reasons_supported: boolean;
  items: ClaimsAdditionGap[];
  subtractions: ClaimsBilledSubtraction[];
};

/** 月の実績のまとめの、指定の種類 1 つ分 */
export type ClaimsFacilityMonthService = {
  service_type_code: string;
  /** addition には処遇改善などの率の行も入る。subtraction はマイナス */
  units: { base: number; addition: number; subtraction: number; total: number };
  /** 提供時間の区分ごとの基本（短い順）。区分を持たない基本は time_band が null */
  time_bands: { time_band: string | null; clients: number; count: number; units: number }[];
  /** 訪問看護（13・63）の基本を、職種と所要時間の区分ごとにまとめたもの（看護師 → 准看護師 → リハ職・短い順）。リハ職の count は 20 分ごとの回数。ほかの種類は空 */
  visit_bases: { staff: "nurse" | "jun_nurse" | "pt_ot_st"; min_minutes: number; max_minutes: number | null; clients: number; count: number; units: number }[];
  /** 基本の単位数に加算が入っているもの（訪問看護の夜間・早朝・深夜、複数名、長時間）。増えた単位数は明細から分からない。ほかの種類は空 */
  in_base_additions: { key: string; name: string; clients: number; count: number }[];
  additions: { code: string; name: string; clients: number; count: number; units: number }[];
  /** 基本の単位数に減算が入っているもの（定員超過・人員欠如・2〜3 時間、訪問看護の虐待防止・業務継続）は人数だけで、code・count・units が null */
  subtractions: { code: string | null; name: string; clients: number; count: number | null; units: number | null }[];
};
/** 計算に入っていない理由（1 人に 1 つ）。not_delivered = 居宅が利用票を未交付 / no_sheet = 提供票が無い / unconfirmed = 提供票が未確定 / confirmed_no_records = 確定したが訪問の記録が無い / not_calculated = 確定したが明細書が無い */
export type ClaimsMonthNotComputedReason = "not_delivered" | "no_sheet" | "unconfirmed" | "confirmed_no_records" | "not_calculated";
/** 計算に入っていない人。people は利用者を読む権限が無ければ null（人数だけ） */
export type ClaimsFacilityMonthNotComputed = {
  clients: number;
  /** 理由ごと。人数の合計は clients と同じ */
  reasons: { reason: ClaimsMonthNotComputedReason; clients: number; people: { client_id: string; name: string }[] | null }[];
  /** 確定の前のチェックで出る直す事（1 人が複数に入る・計算に入らない理由ではない）。text はそのまま出す文。利用者か事業所を読む権限が無ければ null */
  fixes: { rule_id: string; severity: "error" | "warning"; text: string; clients: number; people: { client_id: string; name: string }[] | null }[] | null;
};
/** GET /claims/facilities/:facilityId/month-actuals?year_month=（月の実績のまとめ・事業所 × 提供月） */
export type ClaimsFacilityMonthActuals = {
  facility_id: string;
  year_month: string;
  /** 利用した人の数（通所は出席、訪問看護は実施済みの介護保険の訪問。医療保険の訪問は数えない）。利用予定を読む権限が無ければ null */
  clients: number | null;
  /** のべ利用日数（人 × 日）。利用予定を読む権限が無ければ null */
  attended_days: number | null;
  /** 訪問の回数（訪問看護だけ・実施済みの介護保険の訪問）。ほかの種類と、利用予定を読む権限が無い人は null */
  visits: number | null;
  /** 明細書の結果。その月の明細書が 1 件も無ければ null（0 ではない） */
  billing: {
    /** 明細書のある人の数（計算が一部の人だけの月は clients より少ない） */
    computed_clients: number;
    total_units: number;
    /** 区分支給限度額を超えた単位数と人数 */
    over_limit_units: number;
    over_limit_clients: number;
    insurance_claim_yen: number;
    /** 公費の請求額（法別の合計）と、公費のある人の数 */
    kohi_claim_yen: number;
    kohi_clients: number;
    copay_yen: number;
    /** 保険請求額 + 公費 + 利用者負担 */
    total_yen: number;
    /** 指定の種類ごと（種類のコードの順） */
    services: ClaimsFacilityMonthService[];
    /** 提供票で請求しない種類の事業所と、事業所を読む権限が無い人は null */
    not_computed: ClaimsFacilityMonthNotComputed | null;
  } | null;
};

/** 突き合わせ（記録 → 提供票 → 明細書）で比べる項目。records_sheets = 記録と確定した提供票、sheets_statements = 確定した提供票と明細書 */
export type ClaimsMonthReconciliationCheckKey = "records_sheets_clients" | "records_sheets_days" | "sheets_statements_clients" | "sheets_statements_units";
/** match = 1 人ずつ見ても合う / differ = 違う人が 1 人でもいる（合計が同じでも） / unknown = 比べられない */
export type ClaimsMonthReconciliationStatus = "match" | "differ" | "unknown";
/**
 * 違いの種類と、people の left / right。
 * - no_sheet: 記録に居るが、確定した提供票が無い（left = 記録の日数・right = null）
 * - no_statement: 提供票は確定したが、明細書が無い（left = 提供票の単位数〔分からなければ null〕・right = null）
 * - no_confirmed_sheet: 明細書はあるが、確定した提供票が無い（left = null・right = 明細書の単位数の合計）
 * - days: 記録と提供票で利用日が違う（left = 記録の日数・right = 提供票の日数）
 * - record_content: 日数は合うが、計算のときに提供票と記録の中身が違った（left・right とも null・中身は finding_text）
 * - units: 提供票と明細書の単位数が違う（left = 提供票・right = 明細書の、提供票に載る分）
 */
export type ClaimsMonthReconciliationDifferenceKind = "no_sheet" | "no_statement" | "no_confirmed_sheet" | "days" | "record_content" | "units";
/** GET /claims/facilities/:facilityId/month-reconciliation?year_month=（月の突き合わせ・事業所 × 提供月）。保存した値を読むだけで、計算はしない */
export type ClaimsFacilityMonthReconciliation = {
  facility_id: string;
  year_month: string;
  /** 提供票で請求する種類の事業所か。false なら、下の値は null か空 */
  provision_billed: boolean;
  /** 下の checks のまとめ。1 つでも differ なら differ、無くて unknown があれば unknown */
  overall: ClaimsMonthReconciliationStatus;
  /** 記録（人とのべ日数）。通所介護（出席）と訪問看護（実施済みの介護保険の訪問）だけ。visits は訪問看護だけの訪問の回数で、比べない（通所は null）。利用予定を読む権限が無ければ null */
  records: { clients: number; days: number; visits: number | null } | null;
  /** 実績を確定した提供票。units は比べる人の分（not_compared の人を含まない） */
  sheets: { clients: number; days: number; units: number } | null;
  /** 明細書。まだ計算していなければ null。units = sheet_units + statement_only_units + not_compared.statement_units */
  statements: {
    clients: number;
    units: number;
    /** 提供票に載る分（日ごとのサービスコード）。sheets.units と比べる */
    sheet_units: number;
    /** 提供票に載らない分（月ごとの加算など）。内訳は statement_only */
    statement_only_units: number;
    insurance_claim_yen: number;
    kohi_claim_yen: number;
    copay_yen: number;
    total_yen: number;
  } | null;
  statement_only: { code: string; name: string; clients: number; units: number }[];
  /** 単位数を比べない人（総合事業は月ごとの単位で提供票の回数と形が違う・提供票の行に単位数が入っていない）。いなければ null */
  not_compared: { clients: number; statement_units: number } | null;
  /** 比べる値が無いときは left / right が null */
  checks: { key: ClaimsMonthReconciliationCheckKey; left: number | null; right: number | null; status: ClaimsMonthReconciliationStatus }[];
  /** 違う人。いない種類は出さない。people は利用者を読む権限が無ければ null（人数だけ） */
  differences: {
    kind: ClaimsMonthReconciliationDifferenceKind;
    clients: number;
    people: {
      client_id: string;
      name: string;
      statement_id: string | null;
      left: number | null;
      right: number | null;
      /** 今ある判定で分かる理由。recalculate = 計算のあとで提供票の確定が変わった。分からなければ null */
      reason: ClaimsMonthNotComputedReason | "recalculate" | null;
      /** 計算か確定のときに明細書に付いた「提供票と記録が違う」の文。無ければ null */
      finding_text: string | null;
    }[] | null;
  }[];
};

/** 医療保険の月の突き合わせで比べる組。lines_receipts_yen = 明細の行の合計と、明細の合計の額 */
export type ClaimsIryoMonthCheckKey =
  | "records_confirmed_clients"
  | "records_confirmed_visits"
  | "confirmed_receipts_clients"
  | "confirmed_receipts_visits"
  | "lines_receipts_yen";
/**
 * 違いの種類。not_confirmed = 訪問の月の確定がまだ / visits_changed = 確定のあとで訪問が変わった / no_receipt = 確定したのに明細が無い /
 * receipt_visits = 確定した訪問と明細の訪問が違う / no_amount = 明細の金額が決まっていない / receipt_yen = 明細の行の合計と額が違う
 */
export type ClaimsIryoMonthDifferenceKind = "not_confirmed" | "visits_changed" | "no_receipt" | "receipt_visits" | "no_amount" | "receipt_yen";

/** 明細の額の合計（円）。total = insurer + kohi + copay − rounding（rounding は本人負担の 10 円未満の四捨五入の差） */
export type ClaimsIryoMonthYen = { total_yen: number; insurer_yen: number; kohi_yen: number; copay_yen: number; rounding_yen: number };

/** GET /claims/facilities/:facilityId/iryo-month-reconciliation?year_month=（医療保険の月の突き合わせ・事業所 × 提供月）。保存した値を読むだけで、計算はしない */
export type ClaimsFacilityIryoMonthReconciliation = {
  facility_id: string;
  year_month: string;
  overall: ClaimsMonthReconciliationStatus;
  /** 実施済みの医療保険の訪問。利用予定を読む権限が無ければ null */
  records: { clients: number; visits: number } | null;
  /** 訪問の月の確定。利用予定を読む権限が無ければ null */
  confirmed: { clients: number; visits: number } | null;
  /** 明細。まだ計算していなければ null。額は、決まっている明細だけの合計 */
  receipts: ({ clients: number; visits: number; receipts: number } & ClaimsIryoMonthYen) | null;
  /** 比べる値が無いときは left / right が null */
  checks: { key: ClaimsIryoMonthCheckKey; left: number | null; right: number | null; status: ClaimsMonthReconciliationStatus }[];
  /** 違う人。いない種類は出さない。people は利用者を読む権限が無ければ null（人数だけ）。left / right は訪問の回数（receipt_yen は円） */
  differences: {
    kind: ClaimsIryoMonthDifferenceKind;
    clients: number;
    people: { client_id: string; name: string; receipt_id: string | null; left: number | null; right: number | null }[] | null;
  }[];
};

/** 明細の行を、算定した項目ごとにまとめたもの。clients = 人数、count = 回数 */
export type ClaimsIryoMonthLine = { code: string; name: string; clients: number; count: number; yen: number };

/** GET /claims/facilities/:facilityId/iryo-month-actuals?year_month=（医療保険の月の実績のまとめ・事業所 × 提供月）。保存した値を読むだけで、計算はしない */
export type ClaimsFacilityIryoMonthActuals = {
  facility_id: string;
  year_month: string;
  /** 実施済みの医療保険の訪問（人・のべ日数・回数）。利用予定を読む権限が無ければ null */
  records: { clients: number; days: number; visits: number } | null;
  /** 明細の合計。まだ計算していなければ null。額と項目は、額の決まっている明細だけ（決まっていない明細の数 = no_amount） */
  billing: ({
    clients: number;
    receipts: number;
    no_amount: number;
    /** 基本療養費 */
    basic: ClaimsIryoMonthLine[];
    /** 管理療養費 */
    management: ClaimsIryoMonthLine[];
    /** 加算など、ほかの項目 */
    additions: ClaimsIryoMonthLine[];
  } & ClaimsIryoMonthYen) | null;
};

export const insurerNumberSchema = z.string().regex(/^\d{6}$/, "insurerNumber は 6桁です");

export const insuredNumberSchema = z
  .string()
  .regex(/^[Hh0-9]\d{9}$|^\d{10}$/, "insuredNumber は 10桁（生保単独は先頭 H）です");

export const payerNumberSchema = z.string().regex(/^\d{8}$/, "payerNumber は 8桁です");

export const recipientNumberSchema = z.string().regex(/^\d{7}$/, "recipientNumber は 7桁です");

/** 事業所番号 10 桁の構成分解（`parseOfficeNumber` の戻り値）。 */
export interface OfficeNumberParts {
  /** 都道府県コード 2 桁（'01'〜'47'）。 */
  prefectureCode: string;
  /** 事業所区分 1 桁（みなし指定は医療機関種別を表す — 病院 1 / 歯科 3 / 薬局 4 等。総合事業は A など英字も入る）。 */
  officeKind: string;
  /** 郡市区コード 2 桁。 */
  cityCode: string;
  /** 連番 4 桁。 */
  serial: string;
  /** 検証番号 1 桁。**算式未確認のため値の妥当性は検証していない**（桁として切り出すだけ）。 */
  checkDigit: string;
}

export const OFFICE_NUMBER_STRUCTURE_MESSAGE =
  "事業所番号は 10 桁です（先頭 2 桁は都道府県の番号 01〜47。英字を使えるのは 3 桁目だけ）";

/**
 * 事業所番号 10 桁を構成に分解する。構成が不正なら `null`。
 *
 * 入力は「正規化済みの 10 桁」を想定する。形は `@qaito/schemas/office-number`（全角・空白・ハイフンの正規化は
 * `@qaito/schemas/facilities` の `officeNumberFieldSchema` が入力段で行う唯一の SoT。
 * ここでそれを再実装しない — 正規化の二重定義は経路ごとの緩さの差を生む）。
 */
export function parseOfficeNumber(value: string): OfficeNumberParts | null {
  if (!isOfficeNumber(value)) return null;
  const prefectureCode = value.slice(0, 2);
  const pref = Number.parseInt(prefectureCode, 10);
  if (pref < 1 || pref > 47) return null;
  return {
    prefectureCode,
    officeKind: value.slice(2, 3),
    cityCode: value.slice(3, 5),
    serial: value.slice(5, 9),
    checkDigit: value.slice(9, 10),
  };
}

/** 事業所番号の構成検証（チェックデジットの値は見ない）。 */
export const officeNumberStructureSchema = z
  .string()
  .refine((v) => parseOfficeNumber(v) !== null, { message: OFFICE_NUMBER_STRUCTURE_MESSAGE });

/** createBatch(input) */

const riyohyoMonthCertFields = {
  certValidFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  certValidTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  kubunShikyuLimitUnits: z.number().int().min(0).max(999999).nullish(),
  limitPeriodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  limitPeriodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  careLevelChange: z
    .object({ careLevelCode: z.string().max(2), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })
    .nullish(),
};

export const createRiyohyoMonthSchema = z.object({
  clientId: z.string().uuid(),
  carePlanId: z.string().uuid().nullish(),
  targetMonth: z.string().regex(/^\d{4}-\d{2}-01$/),
  hokenshaNo: z.string().regex(/^\d{6}$/).nullish(),
  hihokenshaNo: z.string().regex(/^[H0-9][0-9]{9}$/).nullish(),
  careLevelCode: z.string().max(2).nullish(),
  ...riyohyoMonthCertFields,
  facilityId: recordFacilityIdField,
});
export type CreateRiyohyoMonthBody = z.infer<typeof createRiyohyoMonthSchema>;

/** 月ヘッダの更新（編集できる状態のときだけ）。送ったキーだけを変える */
export const updateRiyohyoMonthHeaderSchema = z.object({
  hokenshaNo: z.string().regex(/^\d{6}$/).nullish(),
  hihokenshaNo: z.string().regex(/^[H0-9][0-9]{9}$/).nullish(),
  careLevelCode: z.string().max(2).nullish(),
  carePlanId: z.string().uuid().nullish(),
  /**
   * 前月までの短期入所利用日数（ケアマネの利用票に書かれた日数・様式第7表の見出し）。null で消すと、提供票は
   * 認定の初月からの利用票の短期入所の行から数える（claims の `loadPrevShortStayDays`）。
   */
  prevTankiNyushoDays: z.number().int().min(0).max(366).nullish(),
  ...riyohyoMonthCertFields,
});
export type UpdateRiyohyoMonthHeaderBody = z.infer<typeof updateRiyohyoMonthHeaderSchema>;

/**
 * 利用票の状態の操作（交付・実績の受領・締め・再交付・開き直し）の本文。
 * 開き直し（reopen）は承認した職員の ID が要る（無ければ core が approval_required で断る）。
 */
export const riyohyoMonthOpSchema = z.object({
  /** 開き直しを承認した職員の ID（staff.staff.id）。 */
  approvedByStaffId: z.string().uuid().nullish(),
  /** 補足。ID・事由コードだけで、個人の情報は書かない。 */
  note: z.string().max(500).nullish(),
});
export type RiyohyoMonthOpBody = z.infer<typeof riyohyoMonthOpSchema>;

export const transmitResultSchema = z.object({
  job_id: z.string().uuid(),
  status: z.enum(["sent", "arrived", "error"]),
  receipt_number: z.string().max(64).optional(),
  gateway_status: z.string().max(16).optional(),
  error: z.object({ code: z.string().max(64), message: z.string().max(512) }).optional(),
});

export type TransmitResultPayload = z.infer<typeof transmitResultSchema>;

/** 開き直しのツールの本文（承認した職員を必須にする） */
export const riyohyoMonthReopenSchema = riyohyoMonthOpSchema.extend({
  approvedByStaffId: z.string().uuid(),
});

export const createBatchSchema = z.object({
  facilityId: z.string().uuid("facilityId は UUID 形式です"),
  billingYearMonth: yearMonthSchema,
});
export type CreateBatchInput = z.infer<typeof createBatchSchema>;

export const confirmBatchSchema = z.object({
  waivedFindingIds: z.array(z.string().uuid()).default([]),
});
export type ConfirmBatchInput = z.infer<typeof confirmBatchSchema>;

/** recordBatchSubmitted(batchId, input) — Phase A 手動記録 */
export const recordBatchSubmittedSchema = z.object({
  submittedAt: z.string().datetime({ offset: true }),
});
export type RecordBatchSubmittedInput = z.infer<typeof recordBatchSubmittedSchema>;

/**
 * withdrawBatchSubmission(batchId, input) — 提出の取り下げ（電子請求受付システムで取り下げたあと）。
 * 月締めを取り消し、配下の明細書も取り消す。理由は必須（月締めの取消の理由と監査に残す）。
 */
export const withdrawBatchSubmissionSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});
export type WithdrawBatchSubmissionInput = z.infer<typeof withdrawBatchSubmissionSchema>;

export const assignStatementsToBatchSchema = z.object({
  statementIds: z.array(z.string().uuid()).min(1),
});
export type AssignStatementsToBatchInput = z.infer<typeof assignStatementsToBatchSchema>;

export const voidBatchSchema = z.object({
  reason: z.string().min(1, "取消理由は必須です").max(2000),
});
export type VoidBatchInput = z.infer<typeof voidBatchSchema>;

/** recordStatementStatus(statementId, input) — 前方遷移のみサーバ検証（statement-transitions.ts が正） */
export const recordStatementStatusSchema = z.object({
  to: z.enum(manualStatementStatuses),
  notedAt: z.string().datetime({ offset: true }),
  memo: z.string().max(2000).optional(),
});
export type RecordStatementStatusInput = z.infer<typeof recordStatementStatusSchema>;

/** updateStatementNote(statementId, input) — 明細書の備考（月次請求の一覧の自由記入・500 字まで。空は null で消す） */
export const STATEMENT_NOTE_MAX = 500;
export const updateStatementNoteSchema = z.object({
  note: z.string().max(STATEMENT_NOTE_MAX).nullable(),
});
export type UpdateStatementNoteInput = z.infer<typeof updateStatementNoteSchema>;

/** まとめて刷る請求書の上限（GET の URL に id を並べるので、CloudFront の URL の上限 8,192 バイトに収める） */
export const INVOICE_PDF_BUNDLE_MAX = 100;

/** getInvoicesForPdf(input) — まとめて刷る請求書（重なりは 1 つにまとめる） */
export const invoicePdfBundleSchema = z.object({
  invoiceIds: z.array(z.string().uuid()).min(1).max(INVOICE_PDF_BUNDLE_MAX),
});
export type InvoicePdfBundleInput = z.infer<typeof invoicePdfBundleSchema>;

/** generateInvoicesForMonth(yearMonth, input?) — 事業所を 1 つに絞るとき（省略 = 見える事業所すべて） */
export const generateInvoicesForMonthSchema = z.object({ facilityId: z.string().uuid().optional() });
export type GenerateInvoicesForMonthInput = z.infer<typeof generateInvoicesForMonthSchema>;

/**
 * createClientInvoice(input) — 1 人分の請求書（下書き）を作る。
 * self_pay = 明細書が無く自費購入だけの人の、自費の請求書 / insured = 自費だけの請求書を発行したあとに明細書が確定した人の、保険の分の請求書
 */
export const createClientInvoiceSchema = z.object({
  facilityId: z.string().guid(),
  clientId: z.string().guid(),
  /** 請求年月（提供月の翌月） */
  billingYearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  kind: z.enum(["self_pay", "insured"]),
});
export type CreateClientInvoiceInput = z.infer<typeof createClientInvoiceSchema>;

/** upsertSelfPayLine(invoiceId, line) の line = SelfPayLineInput（user_invoice_lines・kind 固定 'self_pay'） */
export const selfPayLineSchema = z.object({
  description: z.string().min(1, "descriptionは必須です").max(500),
  quantity: z.number().int().positive().optional().nullable(),
  amountYen: z.number().int(),
  taxClass: z.enum(taxClasses),
  medicalDeductionClass: z.enum(medicalDeductionClassValues).default("none"),
});
export type SelfPayLineInput = z.infer<typeof selfPayLineSchema>;

export const issueReceiptSchema = z
  .object({
    reissueReason: z.string().min(1, "再発行理由は必須です").max(2000).optional(),
  })
  .optional();
export type IssueReceiptInput = z.infer<typeof issueReceiptSchema>;

export const rihaProviderKinds = ["hospital_clinic", "roken", "iryoin"] as const;
export type RihaProviderKind = (typeof rihaProviderKinds)[number];

export const billingProfileInputSchema = z.object({
  regionGradeOverride: z.enum(regionGradeOverrides).optional().nullable(),
  /** 処遇改善の区分は体制届出で決まる（`shogu_kaizen_*`）。ここで受けるのは、前に入れた区分を消す null だけ */
  shoguKaizenTier: z.null().optional(),
  rihaProviderKind: z.enum(rihaProviderKinds).optional().nullable(),
  /** 非推奨（R6）: 受けても無視する。請求は事業所の主の指定サービスの種類だけで計算する。外すのは SDK の次の major */
  serviceTypeCodeOverride: z.string().length(2).optional().nullable(),
  /** 非推奨: 受けても無視する。指定の別と有効期限は指定サービス（facility.services）が持つ。外すのは SDK の次の major */
  designationKind: z.enum(designationKinds).optional(),
  designationValidUntil: z.string().date().optional().nullable(),
  /** 非推奨: 受けても無視する。医療保険の訪問看護の指定サービス（facility.services）が持つ。外すのは SDK の次の major */
  iryoStationCode: z.string().regex(/^[0-9]{7}$/).nullish(),
  iryoPrefectureCode: z.string().regex(/^(0[1-9]|[1-3][0-9]|4[0-7])$/).nullish(),
  /** 請求先の国保連の電話（数字とハイフン・伝送管理に出す。職員が手で入れる） */
  kokuhorenPhone: z.string().trim().max(20).regex(/^[0-9][0-9-]*$/).optional().nullable(),
  /** 請求先の国保連のページの URL（http(s) だけ・伝送管理に出す。職員が手で入れる） */
  kokuhorenUrl: z.string().trim().max(500).url().regex(/^https?:\/\//).optional().nullable(),
  active: z.boolean().default(true),
});
export type BillingProfileInput = z.infer<typeof billingProfileInputSchema>;

export { SHOGAI_FILING_CATALOG, SHOGAI_SEIKATSU_KAIGO, shogaiFilingGroups, shogaiFilingInfo, type FilingHeadcount, type ShogaiFilingGroup, type ShogaiFilingInfo } from "./shogai-filings";
export { SHOGU_FILING_CATALOG, shoguFilingGroups, shoguFilingInfo, type ShoguFilingGroup, type ShoguFilingInfo } from "./shogu-filings";

/** 体制届出を登録できる加算（介護保険・総合事業・医療保険と、障害福祉の生活介護・介護の処遇改善） */
export const filingGroups = [...additionGroups, ...shogaiFilingGroups, ...shoguFilingGroups] as const;
export type FilingGroup = (typeof filingGroups)[number];

/** 届出に付ける人数（常勤看護職員等配置 = 看護職員の常勤換算の整数部分・就労移行支援体制 = 前年度の就労定着者） */
const filingHeadcountSchema = z.number().int().min(1).max(999);

/**
 * 決まりより遅い届出を、人が選べば（`fromApril`）早い月から算定できるときの、その始まり。選べない届出は null。
 * 障害福祉は 4 月に出した届出をその年の 4 月から、介護の処遇改善は令和8年だけの期間（shogu-filings.ts）。
 */
export function filingEarlyStart(group: string, filedAt: string | null | undefined): string | null {
  if (!filedAt) return null;
  const [year, day] = [filedAt.slice(0, 4), filedAt.slice(5, 10)];
  const late = shoguFilingInfo(group)?.lateFiling;
  if (late) return year === late.year && day >= late.from && day <= late.until ? `${year}-${late.start}` : null;
  return shogaiFilingInfo(group)?.aprilException && day.startsWith("04-") ? `${year}-04-01` : null;
}

export const saveAdditionFilingSchema = z
  .object({
    acceptanceNumber: z.string().trim().max(100).nullish(),
    additionGroup: z.enum(filingGroups),
    /** どの指定サービスの届出か（種類 2 桁）。省略・null は事業所の主の指定（行にはいつも区分と種類を書く）。医療保険（iryo_*）と障害福祉（seikatsu_kaigo_*）の加算は見ない（いつもその制度の指定） */
    serviceTypeCode: z.string().regex(/^[0-9A-Z]{2}$/).nullish(),
    filedAt: z.string().date().optional().nullable(),
    acceptedAt: z.string().date("acceptedAt は YYYY-MM-DD 形式です").nullish(),
    /** 人数。常勤看護職員等配置と就労移行支援体制だけ（必須） */
    headcount: filingHeadcountSchema.nullish(),
    /** 遅い届出の特例: 4 月に出した届出を、その年の 4 月から算定する（障害福祉の前年度の実績で決まる加算。介護の処遇改善は令和8年の期間だけで、区分の分かれない種類は 6 月から。`filingEarlyStart`）。既定は使わない */
    fromApril: z.boolean().optional(),
  })
  .superRefine((v, ctx) => {
    const shogai = shogaiFilingInfo(v.additionGroup);
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", message, path: [path] });
    const { countsFrom, countsFromIfEmpty } = filingGroupInfo(v.additionGroup);
    if (!v[countsFrom] && !(countsFromIfEmpty && v[countsFromIfEmpty])) issue(countsFrom, countsFrom === "filedAt" ? "届出日を入れてください" : "受理日を入れてください");
    if ((shogai?.headcount !== undefined) !== (v.headcount != null)) issue("headcount", shogai?.headcount ? "人数を入れてください" : "この加算に人数は要りません");
    if (v.fromApril && !filingEarlyStart(v.additionGroup, v.filedAt)) issue("fromApril", "早い月からの算定は、対象の加算を決まった期間に出した届出だけです");
  })
  .refine((v) => !v.filedAt || !v.acceptedAt || v.acceptedAt >= v.filedAt, {
    message: "受理日は届出日より前にできません",
    path: ["acceptedAt"],
  });
export type SaveAdditionFilingInput = z.infer<typeof saveAdditionFilingSchema>;

/**
 * 体制届出の変更（`PATCH …/addition-filings/:filingId`）。加算グループは変えない（変えるなら別の届出）。
 * 届出日・受理日・4 月の特例を変えたら、算定開始日はサーバが登録と同じ導出（`deriveFilingBillableFrom`）で作り直す。
 * 人数・4 月の特例が付けられる加算かは、core が保存済みの加算と合わせて見る。
 * 片方だけ送ったときの「受理日が届出日より前」は、core が保存済みの値と合わせて見る。
 */
export const updateAdditionFilingSchema = z
  .object({
    /** どの指定サービスの届出か（種類 2 桁）。組の無い古い届出にだけ書ける（決まっている届出の指定は変えられない） */
    serviceTypeCode: z.string().regex(/^[0-9A-Z]{2}$/).optional(),
    acceptanceNumber: z.string().trim().max(100).nullish(),
    filedAt: z.string().date("filedAt は YYYY-MM-DD 形式です").optional().nullable(),
    acceptedAt: z.string().date("acceptedAt は YYYY-MM-DD 形式です").optional(),
    headcount: filingHeadcountSchema.optional(),
    fromApril: z.boolean().optional(),
    notes: z.string().max(1000).optional().nullable(),
  })
  .refine((v) => !v.filedAt || !v.acceptedAt || v.acceptedAt >= v.filedAt, {
    message: "受理日は届出日より前にできません",
    path: ["acceptedAt"],
  });
export type UpdateAdditionFilingInput = z.infer<typeof updateAdditionFilingSchema>;

/**
 * 体制届出の終了（`POST …/addition-filings/:filingId/end`）。行は消さない（請求の履歴を残す）。どちらか 1 つを送る。
 * - `endMonth`（YYYY-MM）: 算定を終える月。`billable_until` はその月の末日（`deriveBillableUntilIso`）。介護保険・医療保険と、処遇改善
 * - `endDate`（YYYY-MM-DD）: 最後に算定する日（要件を外れた日の前日）。介護保険と障害福祉の、処遇改善のほかの届出
 * どちらを受けるかは加算で決まる（`filingGroupInfo` の `endsBy`。介護保険は日で受け、月でも受ける）。違う方を送ると core が断る。
 */
export const endAdditionFilingSchema = z
  .object({
    endMonth: yearMonthSchema.optional(),
    endDate: z.string().date("endDate は YYYY-MM-DD 形式です").optional(),
  })
  .refine((v) => (v.endMonth === undefined) !== (v.endDate === undefined), {
    message: "算定を終える月か日の、どちらか 1 つを入れてください",
    path: ["endMonth"],
  });
export type EndAdditionFilingInput = z.infer<typeof endAdditionFilingSchema>;

export const ADDITION_FILING_EVIDENCE_MIME: readonly string[] = ["application/pdf", "image/jpeg", "image/png"];
export const ADDITION_FILING_EVIDENCE_MAX_BYTES = 20 * 1024 * 1024;
export const attachAdditionFilingFileSchema = z.object({
  stagedId: z.string().uuid(),
  fileName: z.string().trim().min(1).max(200),
});
export type AttachAdditionFilingFileInput = z.infer<typeof attachAdditionFilingFileSchema>;

/**
 * 算定終了月（'YYYY-MM'）→ `billable_until`（その月の末日 'YYYY-MM-DD'）。
 * `billableFromIso`（'YYYY-MM-DD'）の月より前の終了月は null（算定期間が 1 か月も無い）。
 * 形が合わないときも null。暦日として扱う（UTC 正規化。タイムゾーンで結果が動かない）。
 */
export function deriveBillableUntilIso(endMonth: string, billableFromIso: string): string | null {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(endMonth);
  if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(billableFromIso)) return null;
  if (endMonth < billableFromIso.slice(0, 7)) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const d = new Date(Date.UTC(year, month, 0));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/**
 * 事業所のサービス種類コード（2 桁）で、体制届出に並べる加算グループを絞る。
 *
 * 自動算定の対象は `itemCodesByServiceType`、届出保存のみの対象は `filingOnlyServiceTypes`。
 * 地域系の加算（特別地域・中山間地域等の小規模事業所）は代表コードを持たない（`itemCodesByServiceType` が空・
 * `filingOnlyServiceTypes` なし）。通所の種類には無い加算なので、通所だけ外す（固定マスタの組と同じ。届け出ると請求で
 * コードが引けずに止まる）。種別が分からない（null）ときは絞らない。
 *
 * 区分も必ず受ける。障害福祉と医療保険はコードが介護保険と重なるので、コードだけで引くと別の制度の加算が並ぶ。
 * 障害福祉は種別によらず空。医療保険の加算（iryo_*）は医療保険の訪問看護の指定にだけ並ぶ。
 */
export function additionGroupsForServiceType(serviceCategory: string, serviceTypeCode: string | null): AdditionGroup[] {
  if (serviceCategory === "shogai_fukushi") return [];
  if (serviceCategory === "iryo_hoken") return additionGroups.filter((g) => filingRuleForGroup(g) === "iryo");
  if (!serviceTypeCode) return additionGroups.filter((g) => filingRuleForGroup(g) !== "iryo");
  const isTsusho = serviceKindOfCode(serviceTypeCode)?.startsWith("tsusho_") ?? false;
  return additionGroups.filter((g) => {
    const info = ADDITION_GROUP_CATALOG[g];
    if ("iryo" in info.itemCodesByServiceType) return false;
    return serviceTypeCode in info.itemCodesByServiceType
      || (info.filingOnlyServiceTypes?.includes(serviceTypeCode) ?? false)
      || (Object.keys(info.itemCodesByServiceType).length === 0 && !info.filingOnlyServiceTypes && !isTsusho);
  });
}

/** 体制届出に並べる加算（障害福祉の生活介護を含む）。`additionGroupsForServiceType` は国保連請求の加算だけ */
export function filingGroupsForServiceType(serviceCategory: string, serviceTypeCode: string | null): readonly FilingGroup[] {
  if (serviceCategory === SHOGAI_SEIKATSU_KAIGO.serviceCategory) {
    return serviceTypeCode === SHOGAI_SEIKATSU_KAIGO.serviceTypeCode ? shogaiFilingGroups : [];
  }
  const groups = additionGroupsForServiceType(serviceCategory, serviceTypeCode);
  return serviceCategory === "iryo_hoken" ? groups : [...groups, ...shoguFilingGroupsFor(serviceTypeCode)];
}

/** 届出 1 種類の決まり（画面の欄と保存の判定が同じ物を読む） */
export type FilingGroupInfo = ShogaiFilingInfo & {
  /** 算定の始まりを数える日（登録の画面の必須の欄） */
  readonly countsFrom: "filedAt" | "acceptedAt";
  /** 数える日が空の行を、代わりにどの日で数えるか（介護保険の、届出日の無い登録済みの行）。無ければ数えない */
  readonly countsFromIfEmpty?: "acceptedAt";
  /** 数える日の、その日から算定する（翌月・翌々月にしない） */
  readonly startsOnThatDay?: true;
  /** 終わりの受け方。date = 最後に算定する日 / month = 算定を終える月 */
  readonly endsBy: "date" | "month";
};

/**
 * 介護保険の届出の始まりと終わり（老企第36号・令和8年3月13日の版。予防は老計発0317001号の同じ文）:
 * - 始まり: 「届出が毎月15日以前になされた場合には翌月から、16日以降になされた場合には翌々月から」（第一の1(6)）= 届出日で数える
 * - 緊急時訪問看護加算（13・63）だけ「届出を受理した日から」（訪問看護費(18)⑤）
 * - 終わり: 「事実が発生した日から加算等の算定を行わない」（第一の5）= 日で終わる
 * 医療保険（iryo_*）は別の式（受理日・月）。障害福祉の出どころは shogai-filings.ts。
 */
export function filingGroupInfo(group: string): FilingGroupInfo {
  const shogai = shogaiFilingInfo(group);
  if (shogai) return { ...shogai, countsFrom: "filedAt", endsBy: shogai.monthly ? "month" : "date" };
  if (shoguFilingInfo(group)) {
    return { label: additionGroupLabel(group), exclusiveSet: SHOGU_EXCLUSIVE_SET, aprilException: true, monthly: true, countsFrom: "filedAt", countsFromIfEmpty: "acceptedAt", endsBy: "month" };
  }
  const exclusiveSet = (ADDITION_GROUP_CATALOG as Record<string, AdditionGroupInfo | undefined>)[group]?.exclusiveSet;
  const base = { label: additionGroupLabel(group), ...(exclusiveSet ? { exclusiveSet } : {}) };
  if (filingRuleForGroup(group) === "iryo") return { ...base, countsFrom: "acceptedAt", endsBy: "month" };
  if (exclusiveSet === "kango_emergency") return { ...base, countsFrom: "acceptedAt", startsOnThatDay: true, endsBy: "date" };
  return { ...base, countsFrom: "filedAt", countsFromIfEmpty: "acceptedAt", endsBy: "date" };
}

/** 届出日で数えるのに届出日が空の届出（受理日で数えている）。画面と請求の前の確かめが「届出日を入れてください」と知らせる */
export const filingLacksFiledDate = (group: string, filedAt: string | null | undefined): boolean =>
  !filedAt && filingGroupInfo(group).countsFromIfEmpty !== undefined;

/** 月の途中で外れた届出の、その月の加算。not_billed = 付けない / unverified = 決まりの文が見つからない（付けて、確かめるよう知らせる） */
export type FilingEndMonthRule = "not_billed" | "unverified";

const UNVERIFIED = { "*": "unverified" } as const;
const FILING_END_MONTH_RULES: { readonly [G in AdditionGroup]?: Readonly<Record<string, FilingEndMonthRule>> } = {
  kango_emergency_1: { "13": "not_billed", "63": "unverified" },
  kango_emergency_2: { "13": "not_billed", "63": "unverified" },
  kango_special_management: UNVERIFIED,
  kango_system_strength_1: UNVERIFIED,
  kango_system_strength_2: UNVERIFIED,
  kango_system_strength_yobo: UNVERIFIED,
  kobetsu_kunren_2: UNVERIFIED,
  adl_maintenance_1: UNVERIFIED,
  adl_maintenance_2: UNVERIFIED,
  nutrition_assessment: UNVERIFIED,
  nutrition_improvement: UNVERIFIED,
  oral_function_1: UNVERIFIED,
  oral_function_2: UNVERIFIED,
  kagaku_kaigo_suishin: UNVERIFIED,
  life_function_link: UNVERIFIED,
  life_function_link_2: UNVERIFIED,
  tokubetsu_chiiki: UNVERIFIED,
  chusankan_shokibo: UNVERIFIED,
  kyotaku_iryo_kaigo_renkei: UNVERIFIED,
  ittaiteki_service: UNVERIFIED,
  service_taisei_kyoka_1: { A6: "unverified" },
  service_taisei_kyoka_2: { A6: "unverified" },
  service_taisei_kyoka_3: { A6: "unverified" },
  young_dementia: { A6: "unverified" },
};

/** 月の途中で外れた月の扱い。`serviceTypeCode` は届出の指定の種類（届出の行が null なら、主の指定の種類を渡す） */
export function filingEndMonthRule(group: string, serviceTypeCode: string): FilingEndMonthRule | null {
  const rules = (FILING_END_MONTH_RULES as Record<string, Readonly<Record<string, FilingEndMonthRule>> | undefined>)[group];
  return rules?.[serviceTypeCode] ?? rules?.["*"] ?? null;
}

/** 最後に算定する日が、月の末日より前か（= その月の途中で外れた） */
export const endsMidMonth = (billableUntil: string): boolean => deriveBillableUntilIso(billableUntil.slice(0, 7), billableUntil) !== billableUntil;

/**
 * 年度（西暦。例 2026 = 令和8年度）の妥当域。制度上の運用範囲を保守的に固定する。
 *
 * 統合前は web（`saveScaleClassificationSchema`）と api（annual ルート内の inline `z.object`）に
 * 同じ値域が転記されていた。ここを唯一の出どころにする。
 * `coerce` は画面フォーム由来の数値文字列を受けるため（api でも数値文字列を許すのは無害な緩和）。
 */
export const claimsFiscalYearSchema = z.coerce.number().int().min(2000).max(2100);

export const saveScaleClassificationSchema = z.object({
  fiscalYear: claimsFiscalYearSchema,
  scaleClass: z.enum(scaleClasses),
  method: z.enum(scaleClassificationInputMethods),
});
export type SaveScaleClassificationInput = z.infer<typeof saveScaleClassificationSchema>;

export const addScaleClassificationApiSchema = saveScaleClassificationSchema
  .extend({ facilityId: z.string().uuid("facilityId は UUID 形式です") });
export type AddScaleClassificationApiInput = z.infer<typeof addScaleClassificationApiSchema>;

/** POST /claims/annual/scale/:id/confirm — 提案行の人手確定（区分の上書きは任意）。 */
export const confirmScaleClassificationSchema = z.object({
  scaleClass: z.enum(scaleClasses).optional(),
});
export type ConfirmScaleClassificationInput = z.infer<typeof confirmScaleClassificationSchema>;

export const assignTransmissionAgentSchema = z.object({
  facilityId: z.string().uuid("facilityId は UUID 形式です"),
  agentId: z
    .string()
    .regex(/^[A-Za-z0-9]{4,32}$/, "代理人 ID は英数 4〜32 文字です")
    .nullable(),
});
export type AssignTransmissionAgentInput = z.infer<typeof assignTransmissionAgentSchema>;

/**
 * 年次バッチの起動入力（`POST /claims/annual/scale/recompute` /
 * `POST /claims/annual/shogu-filings/ensure`）。
 */
export const annualFiscalYearInputSchema = z.object({ fiscalYear: claimsFiscalYearSchema });
export type AnnualFiscalYearInput = z.infer<typeof annualFiscalYearInputSchema>;

/**
 * `POST /claims/annual/scale/compute` — 単一事業所の evidence プレビュー（非永続）。
 * `opts` は老企36号の判定オプション（6/7 補正月・第一号事業合算・特例算定の強制）。
 */
export const computeScaleEvidenceSchema = z.object({
  facilityId: z.string().uuid("facilityId は UUID 形式です"),
  fiscalYear: claimsFiscalYearSchema,
  opts: z
    .object({
      sevenSeventhsMonths: z.array(z.string().regex(/^\d{4}-\d{2}$/)).max(11).optional(),
      firstIssueEventInclusion: z.boolean().optional(),
      forceSpecialProjection: z.boolean().optional(),
    })
    .optional(),
});
export type ComputeScaleEvidenceInput = z.infer<typeof computeScaleEvidenceSchema>;

/** shogu_kaizen_filings.status（DB CHECK と 1:1）。 */
export const shoguFilingStatuses = ["not_submitted", "submitted", "accepted", "overdue"] as const;
export type ShoguFilingStatus = (typeof shoguFilingStatuses)[number];

/** shogu_kaizen_filings.kind（計画書 / 実績報告）。 */
export const shoguFilingKinds = ["plan", "report"] as const;
export type ShoguFilingKind = (typeof shoguFilingKinds)[number];

/**
 * 届出の状態機械（許可遷移表）。**画面の遷移先セレクタもここから作る**
 * （life の `lifeBatchTransitions` と同型 — 遷移表を UI 側に転記しない）。
 *
 * accepted は終端（受理後の巻き戻しは証跡の改竄に等しい）。overdue → submitted は
 * 「期限超過後の遅延提出」を記録するために許可する。
 */
export const shoguFilingTransitions: Record<ShoguFilingStatus, readonly ShoguFilingStatus[]> = {
  not_submitted: ["submitted", "overdue"],
  overdue: ["submitted"],
  submitted: ["accepted"],
  accepted: [],
};

/** `from` からの許可遷移先（未知の値は空 = 何もできない）。 */
export function allowedShoguFilingTransitions(from: string): readonly ShoguFilingStatus[] {
  return shoguFilingTransitions[from as ShoguFilingStatus] ?? [];
}

export function canTransitionShoguFiling(from: string, to: ShoguFilingStatus): boolean {
  return allowedShoguFilingTransitions(from).includes(to);
}

/**
 * POST /claims/annual/shogu-filings/:id/transition — 状態遷移の記録。
 * `not_submitted` へは戻せない（遷移表に無いので core が INVALID_STATE で拒否する）。
 */
export const transitionShoguFilingSchema = z.object({
  to: z.enum(["submitted", "accepted", "overdue"]),
  submittedAt: z.string().date("submittedAt は YYYY-MM-DD 形式です").optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});
export type TransitionShoguFilingInput = z.infer<typeof transitionShoguFilingSchema>;

/**
 * 算定開始日ルールの分類（Phase A 通所介護は 'homon_tsusho' のみ実使用）。
 */
export const billableFromRules = ["homon_tsusho", "shisetsu", "iryo"] as const;
export function filingRuleForGroup(group: string): BillableFromRule {
  return group.startsWith("iryo_") ? "iryo" : "homon_tsusho";
}

export type BillableFromRule = (typeof billableFromRules)[number];

export function deriveBillableFromIso(acceptedAtIso: string, rule: BillableFromRule): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(acceptedAtIso);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);

  if (rule === "iryo") {
    const first = new Date(Date.UTC(year, month, 1));
    while ([0, 6].includes(first.getUTCDay()) || isJpHoliday(first.toISOString().slice(0, 10))
      || (month === 0 && first.getUTCDate() <= 3)) {
      first.setUTCDate(first.getUTCDate() + 1);
    }
    return new Date(Date.UTC(year, month + (day === first.getUTCDate() ? 0 : 1), 1)).toISOString().slice(0, 10);
  }
  const targetMonth =
    rule === "homon_tsusho"
      ? month + (day <= 15 ? 1 : 2)
      :
        month + (day === 1 ? 0 : 1);

  const d = new Date(Date.UTC(year, targetMonth, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

/**
 * 届出 1 件の算定開始日（保存と画面のプレビューが同じ関数を呼ぶ）。どの日から数えるか・どの式かは加算で決まる。
 * 加算ごとの例外を足すときは、`filingGroupInfo` に足す（呼ぶ側で日付を作らない）。
 *
 * 介護保険と障害福祉は届出日で数える: 届出が 15 日以前なら翌月・16 日以降なら翌々月（老企第36号 第一の1(6)・障発第1031001号 第一の1⑷）。
 * 介護保険で届出日が空のときだけ、受理日で数える。緊急時訪問看護加算は受理した日から。
 * `fromApril` は遅い届出の特例（`filingEarlyStart`）。障害福祉は同 ⑸「4月中に届出を行うことを認める」。
 */
export function deriveFilingBillableFrom(
  group: string,
  d: { readonly filedAt?: string | null; readonly acceptedAt?: string | null; readonly fromApril?: boolean },
): string | null {
  const info = filingGroupInfo(group);
  const base = d[info.countsFrom] || (info.countsFromIfEmpty && d[info.countsFromIfEmpty]);
  if (!base) return null;
  if (d.fromApril) return filingEarlyStart(group, d.filedAt);
  const monthly = deriveBillableFromIso(base, filingRuleForGroup(group));
  return info.startsOnThatDay && monthly ? base : monthly;
}

/** upsertInsuranceRegistration(clientId, input) — insurance_registrations（E2） */
export const insuranceRegistrationInputSchema = z.object({
  insurerNumber: insurerNumberSchema,
  insuredNumber: insuredNumberSchema,
  validFrom: z.string().date("validFrom は YYYY-MM-DD 形式です"),
  validUntil: z.string().date().optional().nullable(),
});
export type InsuranceRegistrationInput = z.infer<typeof insuranceRegistrationInputSchema>;

/** upsertCopayCertificate(clientId, input) — copay_certificates（E2・毎年8/1切替） */
export const copayCertificateInputSchema = z.object({
  copayRatio: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  validFrom: z.string().date("validFrom は YYYY-MM-DD 形式です"),
  validUntil: z.string().date().optional().nullable(),
});
export type CopayCertificateInput = z.infer<typeof copayCertificateInputSchema>;

/** upsertKohiCertificate(clientId, input) — kohi_certificates（E3・0〜3件/人） */
export const kohiCertificateInputSchema = z.object({
  legalCategory: z.string().length(2, "legalCategory は法別2桁です"),
  payerNumber: payerNumberSchema,
  recipientNumber: recipientNumberSchema,
  benefitRate: z.number().int().min(0).max(100).optional().nullable(),
  copayAmount: z.number().int().nonnegative().optional().nullable(),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(1),
  appliesTo: z.enum(["kaigo", "iryo", "both"]).default("kaigo"),
  ...iryoKohiRuleInputShape,
  validFrom: z.string().date("validFrom は YYYY-MM-DD 形式です"),
  validUntil: z.string().date().optional().nullable(),
  memo: z.string().max(2000).optional().nullable(),
});
export type KohiCertificateInput = z.input<typeof kohiCertificateInputSchema>;

export const paymentNoticeInputSchema = z.object({
  facilityId: z.string().uuid("facilityId は UUID 形式です"),
  paymentYearMonth: z.string().date("paymentYearMonth は YYYY-MM-DD 形式です"),
  receivedAt: z.string().min(1, "receivedAt は必須です"),
  /**
   * 取り込んだ支払決定額通知（`tool.notices`・kind=shiharai_kettei）。原本の保管キーはサーバがそこから引く
   * （鍵を入力で受けない。任意の鍵を保存させない）。
   */
  noticeId: z.string().uuid("noticeId は UUID 形式です"),
  totalPaidYen: z.number().int().nonnegative().optional().nullable(),
});
export type PaymentNoticeInput = z.infer<typeof paymentNoticeInputSchema>;

/**
 * updatePaymentNotice(paymentNoticeId, input) — 登録で入れた項目を直す（`PATCH /claims/payments/notices/:id`）。
 * 事業所は変えない（元の通知の事業所で決まる）。元の通知を替えるときは同じ事業所の支払決定額通知だけ。
 * 送った項目だけ変える（既定値を注入しない）。消込の行がある通知・取消済みの通知は 409。
 */
export const updatePaymentNoticeInputSchema = z.object({
  paymentYearMonth: z.string().date("paymentYearMonth は YYYY-MM-DD 形式です").optional(),
  receivedAt: z.string().min(1, "receivedAt は必須です").optional(),
  noticeId: z.string().uuid("noticeId は UUID 形式です").optional(),
  totalPaidYen: z.number().int().nonnegative().optional().nullable(),
});
export type UpdatePaymentNoticeInput = z.infer<typeof updatePaymentNoticeInputSchema>;

/**
 * voidPaymentNotice(paymentNoticeId, input) — 支払通知の取消（論理・`POST /claims/payments/notices/:id/void`）。
 * 理由は必須。消込の行がある通知は先に消込を取り消す（409）。
 */
export const voidPaymentNoticeInputSchema = z.object({
  reason: z.string().trim().min(1, "取消の理由を入力してください").max(500),
});
export type VoidPaymentNoticeInput = z.infer<typeof voidPaymentNoticeInputSchema>;

export const kokuhorenNoticeKinds = [
  "shinsa_zogen",
  "zogen_tanisu",
  "henrei_ichiran",
  "saishinsa_kettei",
  "kago_kettei",
  "shiharai_uchiwake",
  "shiharai_kettei",
  "jigyoshobetsu_meisai",
  "kogaku_taisho",
] as const;
export type KokuhorenNoticeKind = (typeof kokuhorenNoticeKinds)[number];

/** 通知の受領日時の上限（JST の今日 + 1 日の終わり = 明後日の 0 時 JST の手前）。呼ぶたびに今を読む */
function receivedAtUpperBoundMs(): number {
  return new Date(`${jstToday()}T00:00:00+09:00`).getTime() + 2 * 24 * 60 * 60 * 1000;
}

export const importNoticeInputSchema = z.object({
  staged_id: z.string().uuid("staged_id は UUID 形式です"),
  kind: z.enum(kokuhorenNoticeKinds),
  /** 事業所 ID。PDF の通知のときだけ使う（CSV はファイルの事業所番号から引く） */
  facility_id: z.string().uuid("facility_id は UUID 形式です").optional(),
  /** 受領日時（ISO 8601）。省略時はサーバの現在時刻。上限は JST の明日いっぱい（先の日付の打ち間違いを断る） */
  received_at: z
    .string()
    .datetime({ offset: true })
    .refine((v) => new Date(v).getTime() < receivedAtUpperBoundMs(), "received_at は明日までです")
    .optional(),
});
export type ImportNoticeInput = z.infer<typeof importNoticeInputSchema>;

export const reconcilePaymentsInputSchema = z.object({
  lines: z
    .array(
      z.object({
        statementId: z.string().uuid("statementId は UUID 形式です"),
        decidedYen: z.number().int("decidedYen は整数（円）です"),
      }),
    )
    .min(1, "明細を1件以上入力してください"),
});
export type ReconcilePaymentsInput = z.infer<typeof reconcilePaymentsInputSchema>;

export const userPaymentInputSchema = z.object({
  invoiceId: z.string().uuid("invoiceId は UUID 形式です"),
  method: z.enum(userPaymentMethods),
  amountYen: z.number().int("amountYen は整数（円）です"),
  receivedAt: z.string().date("receivedAt は YYYY-MM-DD 形式です"),
  matched: z.boolean().optional(),
  memo: z.string().max(1000).optional().nullable(),
});
export type UserPaymentInput = z.infer<typeof userPaymentInputSchema>;

export const userPaymentToolInputSchema = userPaymentInputSchema.omit({ matched: true }).extend({
  method: z.enum(["transfer", "cash"]),
});

/** 未収金ステータス（U8 Tabs。SoT = reconcile/user-payments.ts classifyReceivable の閾値） */
export const receivableStatuses = ["unpaid", "partial", "settled"] as const;
export type ReceivableStatus = (typeof receivableStatuses)[number];

export const compliancePeriodKinds = ["bcp", "gyakutai", "teicho", "jinketsu", "pt_kajo", "unei_kijun", "tokutei_shuchu"] as const;
export type CompliancePeriodKind = (typeof compliancePeriodKinds)[number];

/** 居宅介護支援（43）の事業所だけが選べる区分 */
export const KYOTAKU_ONLY_COMPLIANCE_KINDS = ["unei_kijun", "tokutei_shuchu"] as const satisfies readonly CompliancePeriodKind[];

/** 居宅介護支援（43）の事業所か */
function isKyotakuShienServiceType(serviceTypeCode: string | null | undefined): boolean {
  return serviceTypeCode === "43";
}

export const compliancePeriodRetroPolicies = ["none", "to_event_month", "to_discovery_month"] as const;
export type CompliancePeriodRetroPolicy = (typeof compliancePeriodRetroPolicies)[number];

/** 事業所のサービス種類で並ぶ区分。訪問看護（13・63）は訪問回数超過等減算、居宅介護支援（43）は運営基準減算・特定事業所集中減算も持つ */
export function complianceKindsFor(serviceTypeCode: string | null | undefined): CompliancePeriodKind[] {
  const base: CompliancePeriodKind[] = ["bcp", "gyakutai", "teicho", "jinketsu"];
  if (isNursingServiceType(serviceTypeCode)) return [...base, "pt_kajo"];
  if (isKyotakuShienServiceType(serviceTypeCode)) return [...base, ...KYOTAKU_ONLY_COMPLIANCE_KINDS];
  return base;
}

/**
 * その事業所で、この区分の期間を始めてよいか（保存の口が見る）。
 * いまは居宅介護支援だけの区分（運営基準減算・特定事業所集中減算）だけを確かめる。
 * ほかの区分はこれまでどおり事業所の種類を見ない。
 */
export function isComplianceKindAllowedFor(kind: CompliancePeriodKind, serviceTypeCode: string | null | undefined): boolean {
  if ((KYOTAKU_ONLY_COMPLIANCE_KINDS as readonly string[]).includes(kind)) return isKyotakuShienServiceType(serviceTypeCode);
  return true;
}

/**
 * 実施状況のチェック項目のキー（evidence に残す名前）。期間の開始と月ごとの申告が同じ項目を使う。
 * 項目の名前（画面の文言）は @qaito/vocabulary の COMPLIANCE_MESSAGES.evidenceLabels。
 */
export const COMPLIANCE_EVIDENCE_KEYS = {
  bcp: ["bcp_planned", "bcp_training"],
  gyakutai: ["abuse_committee", "abuse_guideline", "abuse_training", "abuse_officer"],
} as const satisfies Partial<Record<CompliancePeriodKind, readonly string[]>>;
export type ComplianceEvidenceKey = (typeof COMPLIANCE_EVIDENCE_KEYS)[keyof typeof COMPLIANCE_EVIDENCE_KEYS][number];

/** その区分のチェック項目のキー（項目の無い区分は空） */
export function complianceEvidenceKeysOf(kind: CompliancePeriodKind): readonly ComplianceEvidenceKey[] {
  return (COMPLIANCE_EVIDENCE_KEYS as Partial<Record<CompliancePeriodKind, readonly ComplianceEvidenceKey[]>>)[kind] ?? [];
}

/** evidence のキーがその区分の項目だけか（空・null は通す） */
function evidenceKeysValid(kind: CompliancePeriodKind, evidence: Record<string, boolean> | null | undefined): boolean {
  if (!evidence) return true;
  const allowed: readonly string[] = complianceEvidenceKeysOf(kind);
  return Object.keys(evidence).every((key) => allowed.includes(key));
}

/**
 * 減算の率・単位（画面の説明に出す値）。計算は請求のエンジンが国のマスタの減算コードで行い、この表は使わない。
 * 改定でマスタが変わったら、ここも合わせて直す（説明の文言は @qaito/vocabulary の COMPLIANCE_MESSAGES が値を差し込む）。
 * - BCP・虐待防止: 所定単位数の 1%（-1/100）
 * - 定員超過・人員欠如: 所定単位数の 70%
 * - 訪問回数超過等減算: 理学療法士等の訪問 1 回につき 8 単位（介護予防の 12 月超は 15 単位）
 * - 運営基準減算（居宅介護支援）: 所定単位数の 50%。2 か月以上続くと所定単位数は算定しない（告示20 イ注6）
 * - 特定事業所集中減算（居宅介護支援）: 1 月につき 200 単位（告示20 イ注10）
 */
export const COMPLIANCE_DEDUCTIONS = {
  ratePercent: 1,
  multiplierPercent: 70,
  ptKajoUnitsPerVisit: 8,
  ptKajoYoboOver12UnitsPerVisit: 15,
  uneiKijunPercent: 50,
  tokuteiShuchuUnitsPerMonth: 200,
} as const;

export const openCompliancePeriodInputSchema = z.object({
  kind: z.enum(compliancePeriodKinds),
  appliesFrom: z.string().date("appliesFrom は YYYY-MM-DD 形式です"),
  evidence: z.record(z.string(), z.boolean()).optional().nullable(),
  retroPolicy: z.enum(compliancePeriodRetroPolicies).default("none"),
}).refine((v) => evidenceKeysValid(v.kind, v.evidence), { path: ["evidence"], message: "チェック項目がこの区分のものではありません" });
export type OpenCompliancePeriodInput = z.infer<typeof openCompliancePeriodInputSchema>;

/** closeCompliancePeriod(periodId, input) — 期間の終了（是正・改善確認） */
export const closeCompliancePeriodInputSchema = z.object({
  appliesUntil: z.string().date("appliesUntil は YYYY-MM-DD 形式です"),
});
export type CloseCompliancePeriodInput = z.infer<typeof closeCompliancePeriodInputSchema>;

export const complianceDeclarationKinds = ["bcp", "gyakutai"] as const;
export type ComplianceDeclarationKind = (typeof complianceDeclarationKinds)[number];
export const complianceDeclarationResults = ["compliant", "noncompliant"] as const;
export type ComplianceDeclarationResult = (typeof complianceDeclarationResults)[number];

const complianceMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "月は YYYY-MM 形式です");

/** upsertComplianceDeclaration(facilityId, input) — 提供月 × 種別の申告（上書き）。不適合なら翌月 1 日から減算の期間を作り、適合なら閉じる */
export const upsertComplianceDeclarationInputSchema = z.object({
  serviceYearMonth: complianceMonthSchema,
  kind: z.enum(complianceDeclarationKinds),
  result: z.enum(complianceDeclarationResults),
  evidence: z.record(z.string(), z.boolean()).optional().nullable(),
}).refine((v) => evidenceKeysValid(v.kind, v.evidence), { path: ["evidence"], message: "チェック項目がこの区分のものではありません" });
export type UpsertComplianceDeclarationInput = z.infer<typeof upsertComplianceDeclarationInputSchema>;

/** listComplianceDeclarations の ?from=&to=（YYYY-MM・両端を含む。省略は全期間） */
export const listComplianceDeclarationsQuerySchema = z.object({
  from: complianceMonthSchema.optional(),
  to: complianceMonthSchema.optional(),
});
export type ListComplianceDeclarationsQuery = z.infer<typeof listComplianceDeclarationsQuerySchema>;

export const facilityIdParam = z.object({ facilityId: z.string().uuid("facilityId は UUID 形式です") });
export const batchIdParam = z.object({ batchId: z.string().uuid("batchId は UUID 形式です") });
export const statementIdParam = z.object({ statementId: z.string().uuid("statementId は UUID 形式です") });
export const invoiceIdParam = z.object({ invoiceId: z.string().uuid("invoiceId は UUID 形式です") });
export const claimsClientIdParam = z.object({ clientId: z.string().uuid("clientId は UUID 形式です") });
export const findingIdParam = z.object({ findingId: z.string().uuid("findingId は UUID 形式です") });
export const paymentNoticeIdParam = z.object({ paymentNoticeId: z.string().uuid("paymentNoticeId は UUID 形式です") });
export const compliancePeriodIdParam = z.object({ periodId: z.string().uuid("periodId は UUID 形式です") });

export const EDITABLE_STATEMENT_STATUSES = ["draft", "validated", "needs_fix"] as const satisfies readonly StatementStatus[];

/** 計算し直してよい状態か。 */
export function isEditableStatementStatus(status: string): boolean {
  return (EDITABLE_STATEMENT_STATUSES as readonly string[]).includes(status);
}

export const STATEMENT_TRANSITIONS: Record<StatementStatus, readonly StatementStatus[]> = {
  draft: ["validated", "needs_fix", "confirmed", "void"],
  validated: ["confirmed", "needs_fix", "draft", "void"],
  needs_fix: ["validated", "draft", "void"],
  confirmed: ["exported", "void"],
  exported: ["submitted"],
  submitted: ["accepted"],
  accepted: ["paid", "assessed", "held", "returned"],
  paid: ["kago_pending"],
  assessed: [],
  held: ["accepted"],
  returned: [],
  kago_pending: ["voided", "paid"],
  voided: [],
  void: [],
} as const;

export const BATCH_TRANSITIONS: Record<BillingBatchStatus, readonly BillingBatchStatus[]> = {
  open: ["locked", "void"],
  locked: ["exported", "void"],
  exported: ["submitted"],
  submitted: [],
  void: [],
} as const;

export type StatementTransitionContext = "unreconcile" | "withdrawal";
export const STATEMENT_CONTEXT_TRANSITIONS: Record<
  StatementTransitionContext,
  Partial<Record<StatementStatus, readonly StatementStatus[]>>
> = {
  unreconcile: { paid: ["accepted"] },
  withdrawal: { exported: ["void"], submitted: ["void"] },
} as const;

/**
 * 提出の取り下げで月締めが通る辺（submitted → void）。**BATCH_TRANSITIONS には載せない**。
 * 表に足すと、取消の口（`voidBatch`）が提出済みの月締めからも通り、審査の結果の有無を見ずに取り消せてしまう。
 * 取り下げの口だけがこの辺を使い、審査の結果が付いた明細書（accepted 以降）が 1 件でもあれば断る。
 */
export const SUBMISSION_WITHDRAWAL = { from: "submitted", to: "void" } as const;

/**
 * from → to が許可されているか。
 * `context` を渡すと**その文脈の辺だけ**を引く（表の辺は通さない）。渡さなければ明細書遷移表だけを引く。
 */
export function isAllowedStatementTransition(
  from: StatementStatus,
  to: StatementStatus,
  context?: StatementTransitionContext,
): boolean {
  if (context) return STATEMENT_CONTEXT_TRANSITIONS[context]?.[from]?.includes(to) ?? false;
  return STATEMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * from → to がバッチ遷移表で許可されているか。
 * `from` は DB 由来の生 status（string）を許容する（未知値は表に無い = false）。呼出側の `as never` を不要にする。
 */
export function isAllowedBatchTransition(from: string, to: BillingBatchStatus): boolean {
  return (BATCH_TRANSITIONS as Record<string, readonly BillingBatchStatus[]>)[from]?.includes(to) ?? false;
}

export function isPreExport(status: StatementStatus): boolean {
  return status === "draft" || status === "validated" || status === "needs_fix" || status === "confirmed";
}

export const adjustmentTriggers = [
  "returned",
  "assessed",
  "kago",
  "copay_retro",
  "benefit_mgmt_revised",
] as const;
export type AdjustmentTrigger = (typeof adjustmentTriggers)[number];

export const adjustmentDetectedBys = ["notice", "local_diff", "manual"] as const;
export type AdjustmentDetectedBy = (typeof adjustmentDetectedBys)[number];

export const adjustmentStatuses = ["detected", "reviewing", "approved", "settled", "withdrawn"] as const;
export type AdjustmentStatus = (typeof adjustmentStatuses)[number];

export const userBillingImpactSchema = z.object({
  currentInvoiceId: z.string().uuid().nullable(),
  /** + = 追加請求 / − = 返金 */
  deltaCopayYen: z.number().int().nullable(),
  deltaMedicalDeductionYen: z.number().int().nullable(),
  basis: z.enum(["notice", "recalc_draft"]),
  note: z.string().min(1).max(1000),
});
export type UserBillingImpact = z.infer<typeof userBillingImpactSchema>;

/** POST /claims/adjustments — 手動起票（detected_by は起票経路が決めるので入力に含めない）。 */
export const openAdjustmentCaseInputSchema = z.object({
  trigger: z.enum(adjustmentTriggers),
  statementId: z.string().uuid(),
  noticeItemId: z.string().uuid().optional(),
  impactDraft: userBillingImpactSchema.optional(),
});
export type OpenAdjustmentCaseInput = z.infer<typeof openAdjustmentCaseInputSchema>;

export const approveAdjustmentCaseInputSchema = z.object({
  actions: z.object({
    reviseStatement: z.boolean(),
    regenerateInvoiceDraft: z.boolean(),
  }),
  reason: z.string().min(1).max(500).optional(),
});
export type ApproveAdjustmentCaseInput = z.infer<typeof approveAdjustmentCaseInputSchema>;

export const kagoKinds = ["same_month", "normal"] as const;
export type KagoKind = (typeof kagoKinds)[number];

export const kagoDecisions = ["approved", "rejected"] as const;
export type KagoDecision = (typeof kagoDecisions)[number];

export const submitKagoClaimInputSchema = z.object({
  statementId: z.string().uuid(),
  kind: z.enum(kagoKinds),
  insurerNumber: insurerNumberSchema,
  submittedAt: z.string().min(1).optional(),
});
export type SubmitKagoClaimInput = z.infer<typeof submitKagoClaimInputSchema>;

export const recordKagoDecisionInputSchema = z.object({
  decision: z.enum(kagoDecisions),
  decidedAt: z.string().min(1).optional(),
});
export type RecordKagoDecisionInput = z.infer<typeof recordKagoDecisionInputSchema>;

/** 返戻一覧の手動突合で人が選ぶ遷移先（返戻 / 保留）。 */
export const manualNoticeMatchTargets = ["returned", "held"] as const;
export type ManualNoticeMatchTarget = (typeof manualNoticeMatchTargets)[number];

export const manualNoticeMatchInputSchema = z.object({
  statementId: z.string().uuid(),
  apply: z.boolean().optional(),
  to: z.enum(manualNoticeMatchTargets).optional(),
});
export type ManualNoticeMatchInput = z.infer<typeof manualNoticeMatchInputSchema>;

const hmSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** 提供票の予定の 1 行（自分の事業所の行）。days は「日 → 予定の回数」（0 の日は送らない・1〜31） */
export const provisionPlanLineSchema = z.object({
  lineId: z.string().uuid().nullable(),
  serviceTypeCode: z.string().regex(/^[0-9A-Z]{2}$/).nullable(),
  serviceCode: z.string().regex(/^[0-9A-Z]{6}$/).nullable(),
  name: z.string().min(1).max(100),
  startTime: hmSchema.nullable(),
  endTime: hmSchema.nullable(),
  unitValue: z.number().int().min(0).max(100000).nullable(),
  days: z.record(z.string().regex(/^([1-9]|[12]\d|3[01])$/), z.number().int().min(0).max(99)),
});
export type ProvisionPlanLineBody = z.infer<typeof provisionPlanLineSchema>;

/** PUT /claims/provision/clients/:clientId/plan — 予定（自分の事業所の行）の保存。yearMonth は提供年月 */
export const saveProvisionPlanSchema = z.object({
  yearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  facilityId: z.string().uuid(),
  lines: z.array(provisionPlanLineSchema).max(100),
});
export type SaveProvisionPlanBody = z.infer<typeof saveProvisionPlanSchema>;

/**
 * POST /claims/provision/clients/:clientId/return — 返送（確定した実績を返した印）。
 * 同じ形で /confirm（実績の確定）・/unconfirm（確定の取り消し）も受ける。yearMonth は提供年月
 */
export const returnProvisionSheetSchema = z.object({
  yearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  facilityId: z.string().uuid(),
});
export type ReturnProvisionSheetBody = z.infer<typeof returnProvisionSheetSchema>;

export const confirmProvisionSheetSchema = returnProvisionSheetSchema.extend({
  dryRun: z.boolean().optional(),
});
export type ConfirmProvisionSheetBody = z.infer<typeof confirmProvisionSheetSchema>;

/** 1 回にまとめて確定できる人数（1 人ごとに請求の計算を通すので、画面はこの数より小さく分けて送る） */
export const PROVISION_CONFIRM_MANY_MAX = 20;

/** POST /claims/provision/confirm — 選んだ人の実績をまとめて確定（通所介護） */
export const confirmProvisionSheetsSchema = returnProvisionSheetSchema.extend({
  clientIds: z.array(z.string().uuid()).min(1).max(PROVISION_CONFIRM_MANY_MAX),
});
export type ConfirmProvisionSheetsBody = z.infer<typeof confirmProvisionSheetsSchema>;

export const listNursingBillingMonthQuerySchema = z.object({
  facilityId: z.string().uuid(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});
export type ListNursingBillingMonthQuery = z.infer<typeof listNursingBillingMonthQuerySchema>;

/**
 * POST /claims/nursing-billing/clients/:clientId/confirm — 介護（提供票）と医療（医療の月の確定）をまとめて確定する。
 * dryRun = チェックだけ（確定しない）。
 */
export const NURSING_MONTHLY_ADDITION_KEYS = ["emergency", "special_management", "initial", "discharge_guidance", "terminal", "kaigo_renkei", "system_strength"] as const;
export type NursingMonthlyAdditionKey = (typeof NURSING_MONTHLY_ADDITION_KEYS)[number];

/** 当月だけ手動追加できる月次加算。金額・単位は入力せず、その月のマスタを使う。 */
export const NURSING_MONTHLY_MANUAL_CODES = ["3001", "3100", "4000", "4001", "4023", "4002", "4003"] as const;
export const NURSING_MONTHLY_MANUAL_CATALOG = {
  "3001": { key: "emergency", name: "緊急時訪問看護加算Ⅰ" },
  "3100": { key: "emergency", name: "緊急時訪問看護加算Ⅱ" },
  "4000": { key: "special_management", name: "特別管理加算Ⅰ" },
  "4001": { key: "special_management", name: "特別管理加算Ⅱ" },
  "4023": { key: "initial", name: "初回加算Ⅰ" },
  "4002": { key: "initial", name: "初回加算Ⅱ" },
  "4003": { key: "discharge_guidance", name: "退院時共同指導加算" },
} as const satisfies Record<(typeof NURSING_MONTHLY_MANUAL_CODES)[number], { key: NursingMonthlyAdditionKey; name: string }>;
export const nursingMonthlyManualAdditionSchema = z.object({
  itemCode: z.enum(NURSING_MONTHLY_MANUAL_CODES),
  quantity: z.number().int().min(1).max(2),
  reason: z.string().trim().min(1).max(500),
}).refine((a) => a.itemCode === "4003" || a.quantity === 1, { path: ["quantity"] });
export type NursingMonthlyManualAddition = z.infer<typeof nursingMonthlyManualAdditionSchema>;
const nursingMonthlyManualAdditionsSchema = z.array(nursingMonthlyManualAdditionSchema).max(4).refine((rows) => {
  const keys = rows.map((a) => NURSING_MONTHLY_MANUAL_CATALOG[a.itemCode].key);
  return new Set(keys).size === keys.length && !(keys.includes("initial") && keys.includes("discharge_guidance"));
});

export const confirmNursingBillingMonthSchema = listNursingBillingMonthQuerySchema.extend({
  manualAdditions: nursingMonthlyManualAdditionsSchema.optional(),
  excludedAdditions: z.array(z.enum(NURSING_MONTHLY_ADDITION_KEYS)).optional(),
  dryRun: z.boolean().optional(),
});
export type ConfirmNursingBillingMonthBody = z.infer<typeof confirmNursingBillingMonthSchema>;

/** DELETE /claims/nursing-billing/clients/:clientId/confirm?facilityId&month — 介護・医療の確定をまとめて取り消す */
export const unconfirmNursingBillingMonthQuerySchema = listNursingBillingMonthQuerySchema;

export const PROVISION_PLAN_BULK_MAX_CLIENTS = 200;

const serviceCode6 = z.string().regex(/^[0-9A-Z]{6}$/);

export const provisionPlanBulkOpSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("add"), serviceCode: serviceCode6, days: z.enum(["base", "none"]).default("base") }),
  z.object({ kind: z.literal("replace"), fromServiceCode: serviceCode6, toServiceCode: serviceCode6 }),
  z.object({ kind: z.literal("remove"), serviceCode: serviceCode6 }),
]);
export type ProvisionPlanBulkOp = z.infer<typeof provisionPlanBulkOpSchema>;

/** POST /claims/provision/plan-bulk/dry-run — 一括設定の下見（書かない。変わる人・行と対象外の人を数える） */
export const previewProvisionPlanBulkSchema = z.object({
  yearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  facilityId: z.string().uuid(),
  clientIds: z.array(z.string().uuid()).min(1).max(PROVISION_PLAN_BULK_MAX_CLIENTS),
  op: provisionPlanBulkOpSchema,
});
export type PreviewProvisionPlanBulkBody = z.infer<typeof previewProvisionPlanBulkSchema>;

/**
 * POST /claims/provision/plan-bulk — 一括設定の実行。下見の件数（変わる人数・行数）と digest（変わる人と、その人の今の行・
 * 書く行をまとめた値）を一緒に送り、サーバーが下見をやり直して違えば書かずに 409（下見からやり直す）。
 * 件数だけだと、人が入れ替わって同じ数になったときに、見せた下見と違う人を書いてしまう
 */
export const applyProvisionPlanBulkSchema = previewProvisionPlanBulkSchema.extend({
  expected: z.object({
    clients: z.number().int().min(0).max(PROVISION_PLAN_BULK_MAX_CLIENTS),
    lines: z.number().int().min(0),
    digest: z.string().regex(/^[0-9a-f]{64}$/),
  }),
});
export type ApplyProvisionPlanBulkBody = z.infer<typeof applyProvisionPlanBulkSchema>;

/** 提供票の読み取りで受けるファイルの種類（画像 / PDF）。 */
export const PROVISION_OCR_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"] as const;

export const analyzeProvisionSheetSchema = z.object({
  base64_content: z.string().min(1),
  mime_type: z.enum(PROVISION_OCR_MIME_TYPES),
  /** 写真を上から帯に分けた続き（`./ocr-images`） */
  extra_parts: ocrExtraPartsSchema.optional(),
  facility_id: z.string().uuid().optional(),
  year_month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
});
export type AnalyzeProvisionSheetBody = z.infer<typeof analyzeProvisionSheetSchema>;

/** 一度に受けるケアプランデータ連携の CSV の数（利用票の組 UPPLAN + UPSIKYU + UPHOSOKU を、何組か） */
export const PROVISION_PLAN_IMPORT_MAX_FILES = 30;

export const importProvisionPlanCsvSchema = z.object({
  facilityId: z.string().uuid(),
  files: z
    .array(z.object({ staged_id: z.string().uuid(), file_name: z.string().min(1).max(255) }))
    .min(1)
    .max(PROVISION_PLAN_IMPORT_MAX_FILES),
});
export type ImportProvisionPlanCsvBody = z.infer<typeof importProvisionPlanCsvSchema>;

export const exportProvisionActualsCsvSchema = z.object({
  facilityId: z.string().uuid(),
  yearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  replace: z.string().length(1).optional(),
});
export type ExportProvisionActualsCsvBody = z.infer<typeof exportProvisionActualsCsvSchema>;

/** GET /claims/provision/plan-import/pending?facilityId= — 取り込めなかった（結び付け待ちの）利用者のまとまり */
export const listProvisionPlanImportPendingQuerySchema = z.object({
  facilityId: z.string().uuid(),
});

/** POST /claims/provision/plan-import/:fileId/groups/:groupNo/link — 結び付け待ちのまとまりを利用者に結んで予定に入れる */
export const linkProvisionPlanImportSchema = z.object({
  facilityId: z.string().uuid(),
  clientId: z.string().uuid(),
  /**
   * 選んだ利用者にその月の被保険者証の登録が無く、CSV の番号と照らせないことを人が確かめた（true のときだけ結ぶ）。
   * 登録があって番号が合わないときは、これを付けても結ばない（別の人の予定に書かない）
   */
  confirmNoInsuredNumber: z.boolean().optional(),
});
export type LinkProvisionPlanImportBody = z.infer<typeof linkProvisionPlanImportSchema>;

/** 提供票の実績の 1 行（サービスコード単位。日 → 回数）。 */
export const provisionActualLineSchema = z.object({
  serviceTypeCode: z.string().regex(/^[0-9A-Z]{2}$/),
  itemCode: z.string().regex(/^[0-9A-Z]{4}$/),
  name: z.string().max(200),
  days: z.record(z.string().regex(/^([1-9]|[12]\d|3[01])$/), z.number().int().min(0).max(99)),
});

/** PUT /claims/provision/clients/:clientId/actuals — 提供票で直した実績の保存（確定の前だけ）。yearMonth は提供年月 */
export const saveProvisionActualsSchema = z.object({
  yearMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  facilityId: z.string().uuid(),
  lines: z.array(provisionActualLineSchema).max(100),
});
export type SaveProvisionActualsBody = z.infer<typeof saveProvisionActualsSchema>;

/** このサービス種類では届出保存のみで、自動算定には未対応か。 */
export function additionFilingIsRegistrationOnly(group: AdditionGroup, serviceTypeCode: string | null): boolean {
  const types = ADDITION_GROUP_CATALOG[group].filingOnlyServiceTypes;
  return !!types && (serviceTypeCode === null || types.includes(serviceTypeCode));
}

/** 医療保険資格。番号は先頭ゼロを保持する。 */
export const iryoHokenRegistrationInputSchema = z.object({
  insurerNumber: z.string().regex(/^(?:\d{6}|\d{8})$/, "保険者番号は6桁または8桁です"),
  cardSymbol: z.string().max(100).nullable().optional(),
  cardNumber: z.string().max(100).nullable().optional(),
  edaban: z.string().regex(/^\d{2}$/).nullable().optional(),
  insuredRelation: z.enum(["self", "family"]),
  benefitRatio: z.union([z.literal(70), z.literal(80), z.literal(90), z.literal(100)]),
  elderlyCopayRatio: z.union([z.literal(10), z.literal(20), z.literal(30)]).nullable().optional(),
  validFrom: z.string().date(),
  validUntil: z.string().date().nullable().optional(),
  source: z.enum(["manual", "ocr", "onshi"]).default("manual"),
  verifiedOn: z.string().date().nullable().optional(),
});
export type IryoHokenRegistrationInput = z.infer<typeof iryoHokenRegistrationInputSchema>;
export const iryoLimitCertificateInputSchema = z.object({
  kind: z.enum(["gendogaku", "gendogaku_genmen", "tokutei_shippei"]),
  incomeClass: z.enum(["ア", "イ", "ウ", "エ", "オ", "現役並みⅠ", "現役並みⅡ", "現役並みⅢ", "一般", "低所得Ⅰ", "低所得Ⅱ"]).nullable().optional(),
  monthlyCapYen: z.union([z.literal(10000), z.literal(20000)]).nullable().optional(),
  validFrom: z.string().date(),
  validUntil: z.string().date().nullable().optional(),
});
export type IryoLimitCertificateInput = z.infer<typeof iryoLimitCertificateInputSchema>;
/** 登録済みの保険者番号から提出先を導く。未検証の番号は推測しない。 */
export function iryoClaimDestination(insurerNumber: string): "kokuhoren" | "shiharai_kikin" {
  if (!/^(?:\d{6}|\d{8})$/.test(insurerNumber)) throw new Error("Invalid medical insurer number");
  return insurerNumber.length === 6 || insurerNumber.startsWith("39") ? "kokuhoren" : "shiharai_kikin";
}

/** monthBasis=billing は前月分と、未割当の確定済み月遅れを返す。既定は提供月。 */
export const listMedicalReceiptsQuerySchema = listNursingBillingMonthQuerySchema.extend({
  monthBasis: z.enum(["service", "billing"]).optional(),
});
export interface IryoReceiptSummary {
  cardSymbol: string | null;
  cardNumber: string | null;
  kohiRecipientNumber: string | null;
  claimTarget: "target" | "excluded" | null;
  exportedAt: string | null;
  month: string;
  batchId: string | null;
  claimKind: string;
  clientKana: string | null;
  insurerNumber: string | null;
  insuranceCategory: "shaho" | "kokuho" | "kouki" | "kohi";
  benefitRatio: number | null;
  kohiCategories: string[];
  id: string;
  clientId: string;
  clientName: string | null;
  status: string;
  destination: string;
  totalYen: number | null;
  insurerYen: number | null;
  copayYen: number | null;
  findingCodes: string[];
  warningCodes: string[];
}

export type ListMedicalReceiptsQuery = z.infer<typeof listMedicalReceiptsQuerySchema>;
export const listMedicalReturnsQuerySchema = z.object({
  facilityId: z.string().uuid(),
  includeMatched: z.boolean().optional(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
});
export const createMedicalBatchSchema = listNursingBillingMonthQuerySchema.extend({
  destination: z.enum(["shiharai_kikin","kokuhoren"]),
  batchKind: z.enum(["primary","resubmit"]).default("primary"),
  /** 指定したときはこの明細だけを割り当てる。省略は従来の全件。 */
  receiptIds: z.array(z.string().uuid()).min(1).max(1000).optional(),
});
export const recordMedicalReturnSchema = z.object({
  returnedOn: z.string().date(), searchNumber: z.string().regex(/^\d{17,30}$/),
  returnKind: z.enum(["administrative","review"]), reasonCode: z.string().regex(/^[0-9A-Za-z]{1,5}$/).nullish(),
});
export const assignLateMedicalReceiptsSchema=z.object({receiptIds:z.array(z.string().uuid()).min(1).max(1000)});
/**
 * GET /claims/iryo/monthly-settings — 月の設定（自己負担上限額管理票）の取得。
 * 上限を他の医療機関・薬局と合算する公費ごとに、その月の管理票の記入を返す。
 */
export const iryoMonthlySettingsQuerySchema = z.object({
  facilityId: z.string().uuid(),
  clientId: z.string().uuid(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});
export type IryoMonthlySettingsQuery = z.infer<typeof iryoMonthlySettingsQuerySchema>;

/**
 * PUT /claims/iryo/monthly-settings — 管理票の記入を保存する（公費の受給者証 1 枚・月 1 行で上書き）。
 * 未確認に戻すときは sheetPresented=false（行は消さない）。
 */
export const saveIryoMonthlySettingSchema = iryoMonthlySettingsQuerySchema.extend({
  kohiCertificateId: z.string().uuid(),
  sheetPresented: z.boolean(),
  /** 当ステーションの徴収前の、他機関を含む当月の累積額（円）。管理票が無い・見ていないときは null */
  otherProviderCumulativeYen: z.number().int().min(0).max(100_000_000).nullable().optional(),
  /** いつ時点: 管理票を確かめ、この日までの記載を写した日（JST）。累積額があるときは必須 */
  asOfDate: z.string().date().nullable().optional().default(null),
  /** 当ステーションの徴収前に上限に達していたか */
  capReachedBefore: z.boolean().default(false),
  note: z.string().max(500).nullable().optional(),
}).superRefine((data, ctx) => {
  if (data.otherProviderCumulativeYen != null && data.asOfDate === null) {
    ctx.addIssue({ code: "custom", path: ["asOfDate"], message: "累積額を入力するときは、いつ時点かを指定してください" });
  }
  if (data.asOfDate !== null && data.asOfDate > jstToday()) {
    ctx.addIssue({ code: "custom", path: ["asOfDate"], message: "管理票を確かめた日は今日以前を指定してください" });
  }
});
export type SaveIryoMonthlySettingInput = z.input<typeof saveIryoMonthlySettingSchema>;

export const importMedicalReturnSchema=z.object({facilityId:z.string().uuid(),stagedId:z.string().uuid(),returnedOn:z.string().date()});
export const matchMedicalReturnSchema=z.object({facilityId:z.string().uuid(),receiptId:z.string().uuid()});

/** 各操作を受け付ける医療請求バッチの状態。 */
export const IRYO_BATCH_ACTIONS = {
  confirm: ["open"],
  export: ["locked", "exported"],
  submit: ["exported"],
  withdraw: ["submitted"],
  void: ["open", "locked"],
} as const;

/** UKE の月次要約・訪問場所。未入力の臨床事実を推測して補わない。 */
export const exportMedicalBatchSchema = z.object({
  useSavedValues: z.boolean().optional(),
  receipts: z.array(z.object({
    receiptId: z.string().uuid(),
    condition: z.string().trim().min(1).max(2400),
    visitStartDate: z.string().date(),
    visitPlace: z.enum(["01", "11", "12", "13", "14", "15", "16", "17", "18", "99"]),
    visitPlaceText: z.string().trim().max(130).optional(),
  }).strict()).min(1).max(10000),
}).strict().superRefine((value, ctx) => {
  if (new Set(value.receipts.map(r => r.receiptId)).size !== value.receipts.length)
    ctx.addIssue({ code: "custom", path: ["receipts"], message: "明細が重複しています。" });
  value.receipts.forEach((r, i) => {
    if (r.visitPlace === "99" && !r.visitPlaceText)
      ctx.addIssue({ code: "custom", path: ["receipts", i, "visitPlaceText"], message: "その他の訪問場所を入力してください。" });
  });
});
export type ExportMedicalBatchInput = z.infer<typeof exportMedicalBatchSchema>;

/** UKE と同じ場所の集合・長さを使う（出力契約は変えない）。 */
export const iryoVisitPlacesQuerySchema = z.object({
  facilityId: z.string().uuid(),
  clientId: z.string().uuid(),
});
export const saveIryoVisitPlaceSchema = iryoVisitPlacesQuerySchema.extend({
  effectiveFrom: z.string().date(),
  placeCode: exportMedicalBatchSchema.shape.receipts.element.shape.visitPlace,
  placeText: z.string().trim().max(130).nullable().optional(),
}).superRefine((v, ctx) => {
  if (v.placeCode === "99" && !v.placeText)
    ctx.addIssue({ code: "custom", path: ["placeText"], message: "場所を入力してください。" });
});
export type IryoVisitPlacesQuery = z.infer<typeof iryoVisitPlacesQuerySchema>;
export type SaveIryoVisitPlaceInput = z.infer<typeof saveIryoVisitPlaceSchema>;
export interface IryoVisitPlace {
  id: string;
  effectiveFrom: string;
  placeCode: ExportMedicalBatchInput["receipts"][number]["visitPlace"];
  placeText: string | null;
}
export interface IryoVisitPlaceHistory {
  clientName: string;
  entries: IryoVisitPlace[];
}
/** GET /claims/iryo/facility-staffing — 機能強化型の、月ごとの看護職員の人数 */
export const iryoFacilityStaffingQuerySchema = z.object({
  facilityId: z.string().uuid(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});
/** PUT /claims/iryo/facility-staffing — 事業所 × 月で 1 行。同じ月は上書き */
export const saveIryoFacilityStaffingSchema = iryoFacilityStaffingQuerySchema.extend({
  /** 常勤の看護職員（保健師・助産師・看護師・准看護師）の人数。サテライトを含む */
  fullTime: z.number().int().min(0).max(999),
  /** 非常勤の看護職員の、常勤換算の人数 */
  partTimeEquivalent: z.number().min(0).max(999),
});
export type IryoFacilityStaffingQuery = z.infer<typeof iryoFacilityStaffingQuerySchema>;
export type SaveIryoFacilityStaffingInput = z.infer<typeof saveIryoFacilityStaffingSchema>;
export interface IryoFacilityStaffing {
  /** その月に算定できる機能強化型の届出（iryo_kinou_kyoka_1〜4）。無ければ人数は要らない */
  filedKinds: string[];
  /** まだ入れていない月は null */
  staffing: { fullTime: number; partTimeEquivalent: number } | null;
}
/** 訪問終了の状況コード（記録条件仕様 別表15）。死亡（04）は利用者の亡くなった日から決まるので選ばない */
export const IRYO_VISIT_END_REASONS = ["01", "02", "03", "99"] as const;
export const saveIryoStatementSchema = z.object({
  receiptId: z.string().uuid(),
  condition: z.string().trim().max(2400).nullable(),
  expectedCondition: z.string().max(2400).nullable(),
  /** 訪問看護の終わり。省くと今の値のまま。reason の null は「続いている」 */
  visitEnd: z.object({
    reason: z.enum(IRYO_VISIT_END_REASONS).nullable(),
    /** その他（99）のときの状況。記録できるのは 10 文字まで */
    text: z.string().trim().max(10).nullable(),
  }).strict().refine(v => v.reason !== "99" || !!v.text, { path: ["text"], message: "終わりの状況を入力してください。" }).optional(),
}).strict();
export type IryoVisitEnd = NonNullable<z.infer<typeof saveIryoStatementSchema>["visitEnd"]>;
export type SaveIryoStatementInput = z.infer<typeof saveIryoStatementSchema>;

export interface IryoUkeDefault {
  totalYen?: number | null;
  destination?: string;
  insuranceRows?: { label: string; payerNumber: string; cardNumber: string; days: number; copayYen: number | null }[];
  conditionOverride?: string | null;
  editable?: boolean;
  receiptId: string;
  clientId: string;
  clientName: string;
  serviceMonth: string;
  insuranceLabel: string;
  condition: { text: string | null; source: "report" | "report_previous_month" | null; reportMonth: string | null; draft: boolean };
  visitStartDate: { date: string | null; source: "intake" | "first_visit" | null };
  visitPlace: { code: IryoVisitPlace["placeCode"]; text: string | null; source: "setting" | "default" };
  /** 月の中で訪問の場所が変わったとき、変わった日の順。visitPlace はその月の最初の場所 */
  visitPlaceChanges: IryoVisitPlaceChange[];
  /** 訪問看護の終わり。臨床情報の閲覧の権限が無ければ null */
  visitEnd: IryoVisitEnd | null;
}
export interface IryoVisitPlaceChange {
  date: string;
  code: IryoVisitPlace["placeCode"];
  text: string | null;
}
export interface IryoUkeDefaults {
  facilityId: string;
  clinicalReadable: boolean;
  /** 医療保険の訪問看護の指定に「要確認」の印が残っている（知らせだけ。出力は止めない） */
  designationUnconfirmed: boolean;
  receipts: IryoUkeDefault[];
}

/** 請求のファイル（UKE）の出力を止めた理由。receiptId・clientName が null のものは、事業所か請求全体の理由 */
export interface IryoExportProblem {
  receiptId: string | null;
  clientName: string | null;
  code: string;
  /** 画面にそのまま出す文（`claimsFindingText`） */
  text: string;
}

/** 療養費明細書。problem が null の値は提出用 UKE のレコードと同じ。 */
export interface IryoStatementView {
  receiptId: string;
  problem: string | null;
  receiptType: { code: string; label: string } | null;
  station: { name: string; code: string | null; prefectureCode: string | null; address: string | null; phone: string | null } | null;
  person: { sex: "1" | "2" | null; birthDate: string | null; benefitRatioPercent: number | null; copayClass: { code: string; label: string } | null; specialCodes: { code: string; label: string }[] };
  payers: { order: number; label: string; payerNumber: string; recipient: string; days: number; totalYen: number; copayYen: number | null }[];
  institutions: { prefecture: string; scoreTable: string; code: string; name: string; doctor: string; lastReport: string | null }[];
  instructions: { kind: string; label: string; from: string; until: string }[];
  /** 臨床の閲覧権限がなければ null。 */
  conditions: { gaf: { score: number; date: string } | null; indicators: string[]; diseases: { code: string; name: string }[] } | null;
}

export const iryoStatementViewParamsSchema = z.object({ id: z.string().uuid() });
