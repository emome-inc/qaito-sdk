/**
 * 介護の処遇改善加算の届出の一覧と決まり（純データ・画面と保存と請求が同じ物を読む）。
 *
 * 率で計算する加算で、請求の judge を通らない。そのため `ADDITION_GROUP_CATALOG`（claims.ts・judge と 1 対 1）には混ぜない。
 * 区分は請求の率の表（`tool.shogu_kaizen_rates.tier`）と同じ。障害福祉の処遇改善は shogai-filings.ts。
 *
 * 決まりの出どころ（老発0313第6号・令和8年3月13日・介護保険最新情報 Vol.1479）:
 * - 始まり: 居宅系は「算定を開始する月の前月15日」（4⑴。区分の変更も同じ・5⑴）= ほかの加算と同じ式
 * - 令和8年だけの扱い: 4 月から算定する届出は 4 月 15 日まで、6 月に加算ができたサービスだけの事業者の 6 月の分は 6 月 15 日まで受ける（4⑴）
 * - 月の単位: 要件を満たさなくなったら、その月の分の算定から区分を変える（Vol.1558 問6-1）
 */
import type { ShoguKaizenTier } from "./claims-masters";

export const shoguFilingGroups = [
  "shogu_kaizen_1_i",
  "shogu_kaizen_1_ro",
  "shogu_kaizen_2_i",
  "shogu_kaizen_2_ro",
  "shogu_kaizen_3",
  "shogu_kaizen_4",
  "shogu_kaizen_single",
] as const;
export type ShoguFilingGroup = (typeof shoguFilingGroups)[number];

export type ShoguFilingInfo = {
  readonly label: string;
  /** 請求の率の区分 */
  readonly tier: ShoguKaizenTier;
  /** この年だけ、この期間（月日）の届出を、人が選べば `start` の日から算定できる */
  readonly lateFiling: { readonly year: string; readonly from: string; readonly until: string; readonly start: string };
};

const APRIL = { year: "2026", from: "04-01", until: "04-15", start: "04-01" } as const;
const JUNE = { year: "2026", from: "05-16", until: "06-15", start: "06-01" } as const;
const NAME = "介護職員等処遇改善加算";

export const SHOGU_FILING_CATALOG: Readonly<Record<ShoguFilingGroup, ShoguFilingInfo>> = {
  shogu_kaizen_1_i: { label: `${NAME}（Ⅰ）イ`, tier: "I1", lateFiling: APRIL },
  shogu_kaizen_1_ro: { label: `${NAME}（Ⅰ）ロ`, tier: "I2", lateFiling: APRIL },
  shogu_kaizen_2_i: { label: `${NAME}（Ⅱ）イ`, tier: "II1", lateFiling: APRIL },
  shogu_kaizen_2_ro: { label: `${NAME}（Ⅱ）ロ`, tier: "II2", lateFiling: APRIL },
  shogu_kaizen_3: { label: `${NAME}（Ⅲ）`, tier: "III", lateFiling: APRIL },
  shogu_kaizen_4: { label: `${NAME}（Ⅳ）`, tier: "IV", lateFiling: APRIL },
  shogu_kaizen_single: { label: NAME, tier: "single", lateFiling: JUNE },
};

/** 同じ期間に 1 つしか届け出られない組 */
export const SHOGU_EXCLUSIVE_SET = "shogu_kaizen";

/** 介護の処遇改善の届出の決まり。処遇改善の届出でなければ null */
export function shoguFilingInfo(group: string): ShoguFilingInfo | null {
  return (SHOGU_FILING_CATALOG as Readonly<Record<string, ShoguFilingInfo | undefined>>)[group] ?? null;
}

/** 加算の無い種類（福祉用具と居宅療養管理指導） */
const WITHOUT_SHOGU: readonly string[] = ["17", "67", "31", "34", "41", "44"];
/** 令和8年6月に加算ができた、区分の分かれない種類（訪問看護・訪問リハ・居宅介護支援と、その予防） */
const SINGLE_TIER: readonly string[] = ["13", "63", "14", "64", "43", "46"];
/** 総合事業で、処遇改善を届け出られる種類（訪問型・通所型。どちらも独自の種類） */
const SOGO_WITH_SHOGU: readonly string[] = ["A2", "A6"];

/** その種類で届け出られる処遇改善の区分（介護保険・総合事業）。種類が分からないときは全部 */
export function shoguFilingGroupsFor(serviceTypeCode: string | null): readonly ShoguFilingGroup[] {
  if (!serviceTypeCode) return shoguFilingGroups;
  if (WITHOUT_SHOGU.includes(serviceTypeCode)) return [];
  if (serviceTypeCode.startsWith("A") && !SOGO_WITH_SHOGU.includes(serviceTypeCode)) return [];
  const single = SINGLE_TIER.includes(serviceTypeCode);
  return shoguFilingGroups.filter((g) => (g === "shogu_kaizen_single") === single);
}
