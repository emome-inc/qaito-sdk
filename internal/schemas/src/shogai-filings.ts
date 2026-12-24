export const SHOGAI_SEIKATSU_KAIGO = { serviceCategory: "shogai_fukushi", serviceTypeCode: "22" } as const;

export const shogaiFilingGroups = [
  "seikatsu_kaigo_base_kyosei_1",
  "seikatsu_kaigo_base_kyosei_2",
  "seikatsu_kaigo_kyosei_service_kanri",
  "seikatsu_kaigo_jinin_haichi_1",
  "seikatsu_kaigo_jinin_haichi_2",
  "seikatsu_kaigo_jinin_haichi_3",
  "seikatsu_kaigo_jinin_haichi_4",
  "seikatsu_kaigo_fukushi_senmon_1",
  "seikatsu_kaigo_fukushi_senmon_2",
  "seikatsu_kaigo_fukushi_senmon_3",
  "seikatsu_kaigo_jokin_kango",
  "seikatsu_kaigo_shikaku_choukaku_1",
  "seikatsu_kaigo_shikaku_choukaku_2",
  "seikatsu_kaigo_koji_nou",
  "seikatsu_kaigo_judo_shien_1",
  "seikatsu_kaigo_judo_shien_2_3",
  "seikatsu_kaigo_judo_shien_chukaku",
  "seikatsu_kaigo_riha",
  "seikatsu_kaigo_shokuji_teikyo",
  "seikatsu_kaigo_encho_shien",
  "seikatsu_kaigo_sogei_1",
  "seikatsu_kaigo_sogei_2",
  "seikatsu_kaigo_sogei_judo",
  "seikatsu_kaigo_shuro_iko",
  "seikatsu_kaigo_nyuyoku_shien",
  "seikatsu_kaigo_eiyo_kaizen",
  "seikatsu_kaigo_chiiki_kyoten",
  "seikatsu_kaigo_shogu_kaizen_1_i",
  "seikatsu_kaigo_shogu_kaizen_1_ro",
  "seikatsu_kaigo_shogu_kaizen_2_i",
  "seikatsu_kaigo_shogu_kaizen_2_ro",
  "seikatsu_kaigo_shogu_kaizen_3",
  "seikatsu_kaigo_shogu_kaizen_4",
] as const;
export type ShogaiFilingGroup = (typeof shogaiFilingGroups)[number];

/** 届出に付ける人数の意味。nursing_staff = 看護職員の常勤換算（小数は切り捨て）/ employed_users = 前年度の就労定着者 */
export type FilingHeadcount = "nursing_staff" | "employed_users";

export type ShogaiFilingInfo = {
  readonly label: string;
  /** 同じ期間に 1 つしか届け出られない組 */
  readonly exclusiveSet?: string;
  /** 人数が要る届出（ほかの届出には付けられない） */
  readonly headcount?: FilingHeadcount;
  /** 4 月に出した届出を、人が選べばその年の 4 月から算定できる（前年度の実績で決まる加算） */
  readonly aprilException?: true;
  /** 月の単位だけで持つ（終わりは月末だけ） */
  readonly monthly?: true;
};

const JININ = "seikatsu_kaigo_jinin_haichi";
const SHOGU = "seikatsu_kaigo_shogu_kaizen";

export const SHOGAI_FILING_CATALOG: Readonly<Record<ShogaiFilingGroup, ShogaiFilingInfo>> = {
  seikatsu_kaigo_base_kyosei_1: { label: "共生型生活介護サービス費（Ⅰ）", exclusiveSet: "seikatsu_kaigo_base" },
  seikatsu_kaigo_base_kyosei_2: { label: "共生型生活介護サービス費（Ⅱ）", exclusiveSet: "seikatsu_kaigo_base" },
  seikatsu_kaigo_kyosei_service_kanri: { label: "サービス管理責任者配置等加算（共生型）" },
  seikatsu_kaigo_jinin_haichi_1: { label: "人員配置体制加算（Ⅰ）", exclusiveSet: JININ, aprilException: true },
  seikatsu_kaigo_jinin_haichi_2: { label: "人員配置体制加算（Ⅱ）", exclusiveSet: JININ, aprilException: true },
  seikatsu_kaigo_jinin_haichi_3: { label: "人員配置体制加算（Ⅲ）", exclusiveSet: JININ, aprilException: true },
  seikatsu_kaigo_jinin_haichi_4: { label: "人員配置体制加算（Ⅳ）", exclusiveSet: JININ, aprilException: true },
  seikatsu_kaigo_fukushi_senmon_1: { label: "福祉専門職員配置等加算（Ⅰ）", exclusiveSet: "seikatsu_kaigo_fukushi_senmon" },
  seikatsu_kaigo_fukushi_senmon_2: { label: "福祉専門職員配置等加算（Ⅱ）", exclusiveSet: "seikatsu_kaigo_fukushi_senmon" },
  seikatsu_kaigo_fukushi_senmon_3: { label: "福祉専門職員配置等加算（Ⅲ）" },
  seikatsu_kaigo_jokin_kango: { label: "常勤看護職員等配置加算", headcount: "nursing_staff" },
  seikatsu_kaigo_shikaku_choukaku_1: { label: "視覚・聴覚言語障害者支援体制加算（Ⅰ）", exclusiveSet: "seikatsu_kaigo_shikaku_choukaku", aprilException: true },
  seikatsu_kaigo_shikaku_choukaku_2: { label: "視覚・聴覚言語障害者支援体制加算（Ⅱ）", exclusiveSet: "seikatsu_kaigo_shikaku_choukaku", aprilException: true },
  seikatsu_kaigo_koji_nou: { label: "高次脳機能障害者支援体制加算", aprilException: true },
  seikatsu_kaigo_judo_shien_1: { label: "重度障害者支援加算（Ⅰ）" },
  seikatsu_kaigo_judo_shien_2_3: { label: "重度障害者支援加算（Ⅱ）・（Ⅲ）" },
  seikatsu_kaigo_judo_shien_chukaku: { label: "重度障害者支援加算の中核的人材の配置体制" },
  seikatsu_kaigo_riha: { label: "リハビリテーション加算" },
  seikatsu_kaigo_shokuji_teikyo: { label: "食事提供体制加算" },
  seikatsu_kaigo_encho_shien: { label: "延長支援加算" },
  seikatsu_kaigo_sogei_1: { label: "送迎加算（Ⅰ）", exclusiveSet: "seikatsu_kaigo_sogei" },
  seikatsu_kaigo_sogei_2: { label: "送迎加算（Ⅱ）", exclusiveSet: "seikatsu_kaigo_sogei" },
  seikatsu_kaigo_sogei_judo: { label: "送迎加算の重度の上乗せ" },
  seikatsu_kaigo_shuro_iko: { label: "就労移行支援体制加算", headcount: "employed_users", aprilException: true },
  seikatsu_kaigo_nyuyoku_shien: { label: "入浴支援加算" },
  seikatsu_kaigo_eiyo_kaizen: { label: "栄養改善加算" },
  seikatsu_kaigo_chiiki_kyoten: { label: "地域生活支援拠点等（緊急時受入・体験利用支援の上乗せ）" },
  seikatsu_kaigo_shogu_kaizen_1_i: { label: "福祉・介護職員等処遇改善加算（Ⅰ）イ", exclusiveSet: SHOGU, monthly: true },
  seikatsu_kaigo_shogu_kaizen_1_ro: { label: "福祉・介護職員等処遇改善加算（Ⅰ）ロ", exclusiveSet: SHOGU, monthly: true },
  seikatsu_kaigo_shogu_kaizen_2_i: { label: "福祉・介護職員等処遇改善加算（Ⅱ）イ", exclusiveSet: SHOGU, monthly: true },
  seikatsu_kaigo_shogu_kaizen_2_ro: { label: "福祉・介護職員等処遇改善加算（Ⅱ）ロ", exclusiveSet: SHOGU, monthly: true },
  seikatsu_kaigo_shogu_kaizen_3: { label: "福祉・介護職員等処遇改善加算（Ⅲ）", exclusiveSet: SHOGU, monthly: true },
  seikatsu_kaigo_shogu_kaizen_4: { label: "福祉・介護職員等処遇改善加算（Ⅳ）", exclusiveSet: SHOGU, monthly: true },
};

/** 障害福祉の届出の決まり。障害福祉の届出でなければ null */
export function shogaiFilingInfo(group: string): ShogaiFilingInfo | null {
  return (SHOGAI_FILING_CATALOG as Readonly<Record<string, ShogaiFilingInfo | undefined>>)[group] ?? null;
}
