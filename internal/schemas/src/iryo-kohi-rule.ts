import { z } from "zod";

export const IRYO_KOHI_RULES = ["ratio_cap", "per_day_cap", "none", "fixed"] as const;
export type IryoKohiRuleKind = (typeof IRYO_KOHI_RULES)[number];
export const iryoKohiRuleKindSchema = z.enum(IRYO_KOHI_RULES);

/** 医療の本人負担の決まり（解決後）。 */
export interface IryoKohiRule {
  kind: IryoKohiRuleKind;
  /** ratio_cap: 本人負担の割合（%）。医療保険の負担割合の方が小さければそちらを使う */
  percent: number | null;
  /** per_day_cap: 1日の本人負担（円） */
  dailyYen: number | null;
  /** per_day_cap: 本人負担をとる月の日数の上限。null = 上限なし */
  maxDaysPerMonth: number | null;
  /** ratio_cap / per_day_cap: 月の上限（円）。fixed: 本人支払額（円）。null = 上限なし（capShared のときは不可） */
  capYen: number | null;
  /** 月の上限を他の医療機関・薬局と合算するか（自己負担上限額管理票） */
  capShared: boolean;
}

/** 法別番号の既定（型・割合・合算）。月の上限は受給者証ごとに違うので持たない。 */
type RuleDefault = Pick<IryoKohiRule, "kind" | "percent" | "capShared">;

const DEFAULTS: Readonly<Record<string, RuleDefault>> = {
  "54": { kind: "ratio_cap", percent: 20, capShared: true },
  "51": { kind: "ratio_cap", percent: 20, capShared: true },
  "52": { kind: "ratio_cap", percent: 20, capShared: true },
  "21": { kind: "ratio_cap", percent: 10, capShared: true },
  "15": { kind: "ratio_cap", percent: 10, capShared: true },
  "16": { kind: "ratio_cap", percent: 10, capShared: true },
  "12": { kind: "none", percent: null, capShared: false },
};

/** 法別番号の既定。既定の無い法別（地方の公費など）は null。 */
export function iryoKohiRuleDefault(legalCategory: string): RuleDefault | null {
  return DEFAULTS[legalCategory] ?? null;
}

/** 受給者証の列（NULL 可）。 */
export interface IryoKohiRuleColumns {
  legalCategory: string;
  iryoCopayRule: string | null;
  iryoCopayPercent: number | null;
  dailyCopayYen: number | null;
  maxCopayDaysPerMonth: number | null;
  capSharedWithOthers: boolean | null;
  /** 証の本人負担額（①②では月の上限、④では本人支払額） */
  copayAmount: number | null;
}

/**
 * 受給者証の列と法別の既定から決まりを解決する。型が決まらない（既定が無く未入力）・必要な金額が欠けるときは
 * null（計算を止めて入力を求める）。
 */
export function resolveIryoKohiRule(c: IryoKohiRuleColumns): IryoKohiRule | null {
  if (c.legalCategory === "12" && c.iryoCopayRule === null && (c.copayAmount ?? 0) > 0) return null;
  const d = iryoKohiRuleDefault(c.legalCategory);
  const parsed = iryoKohiRuleKindSchema.safeParse(c.iryoCopayRule ?? d?.kind);
  if (!parsed.success) return null;
  const kind = parsed.data;
  const rule: IryoKohiRule = {
    kind,
    percent: c.iryoCopayPercent ?? (d?.kind === kind ? d.percent : null),
    dailyYen: c.dailyCopayYen,
    maxDaysPerMonth: c.maxCopayDaysPerMonth,
    capYen: c.copayAmount,
    capShared: c.capSharedWithOthers ?? (d?.kind === kind ? d.capShared : false),
  };
  if (rule.capShared && rule.capYen === null) return null;
  if (kind === "ratio_cap" && rule.percent === null) return null;
  if (kind === "per_day_cap" && rule.dailyYen === null) return null;
  if (kind === "fixed" && rule.capYen === null) return null;
  return rule;
}

/** 受給者証の入力（医療の本人負担の決まり）。kohiCertificateInputSchema に足す項目。 */
export const iryoKohiRuleInputShape = {
  iryoCopayRule: iryoKohiRuleKindSchema.optional().nullable(),
  iryoCopayPercent: z.number().int().min(0).max(100).optional().nullable(),
  dailyCopayYen: z.number().int().nonnegative().optional().nullable(),
  maxCopayDaysPerMonth: z.number().int().min(1).max(31).optional().nullable(),
  capSharedWithOthers: z.boolean().optional().nullable(),
};
