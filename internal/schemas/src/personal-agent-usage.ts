/**
 * パーソナル AI エージェント（Peer）の使った量の口（基盤 place-member の getPersonalAgentUsage・GET /place-member/personal-agent/usage・監査 A6）。
 * 人 × 日のトークン・機能ごとの内訳（鍵のまま）・1 人 1 日の上限に届いたか。会話・声かけの中身は持たない（量だけ）
 */
import { z } from "zod";

/** 期間の最長（コンソールの選び = 今日 / 7 日 / 30 日） */
export const PERSONAL_AGENT_USAGE_MAX_DAYS = 31;

const jstDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** 期間（JST の日付・両端を含む・from ≤ to・31 日まで） */
export const personalAgentUsageQuerySchema = z
  .object({ from: jstDay, to: jstDay })
  .strict()
  .refine((q) => q.from <= q.to, { message: "期間の始まりが終わりより後です" })
  .refine((q) => (Date.parse(`${q.to}T00:00:00Z`) - Date.parse(`${q.from}T00:00:00Z`)) / 86_400_000 < PERSONAL_AGENT_USAGE_MAX_DAYS, { message: "期間が長すぎます" });
export type PersonalAgentUsageQuery = z.infer<typeof personalAgentUsageQuerySchema>;

/** 人 × 日の 1 行 */
export type PersonalAgentUsageDay = {
  /** `${date}|${user_id}` */
  key: string;
  user_id: string;
  user_name: string;
  /** JST の日付（YYYY-MM-DD） */
  date: string;
  /** その日のトークン（入力 + 出力・coco_ の全部が 1 人 1 日の上限に入る） */
  tokens: number;
  /** 機能ごとの内訳（鍵のまま・多い順。feature が無い行は空の鍵） */
  by_feature: { feature: string; tokens: number }[];
  /** 1 人 1 日の上限に届いた日 */
  reached: boolean;
};

export type PersonalAgentUsage = {
  rows: PersonalAgentUsageDay[];
  /** 量の口の打ち切り（5 万件）に届いた（表の上に知らせる・黙って少なく見せない） */
  truncated: boolean;
  /** 1 人 1 日の上限（設定が読めなければ null = 届いた判定をしない） */
  limit: number | null;
};
