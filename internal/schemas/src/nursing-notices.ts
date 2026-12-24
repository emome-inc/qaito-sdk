import { z } from "zod";

/**
 * 訪問看護のお知らせ（`GET /nursing/notices`）。利用者ごとに「まだ済んでいないこと」を行き先が分かる形で返す。
 * 済めば並ばなくなる（既読・消す操作は持たない）。サインや提出のもらい忘れは出さない（利用者の「書類」で見る）。
 */
const queryFlag = z.union([z.boolean(), z.enum(["true", "false"]).transform((value) => value === "true")]);

export const listNursingNoticesQuerySchema = z.object({
  facilityId: z.string().uuid(),
  /** 1 人だけ。このときだけ `checks`（対応状況）も返る */
  clientId: z.string().uuid().optional(),
  /** 自分が今日の前後 14 日に訪問する（した）利用者だけ */
  mine: queryFlag.optional(),
});
export type ListNursingNoticesQuery = z.input<typeof listNursingNoticesQuerySchema>;

export const NURSING_NOTICE_KINDS = ["record", "report", "plan", "intake", "instruction", "visit", "insurance", "nurse_gap"] as const;
export type NursingNoticeKind = (typeof NURSING_NOTICE_KINDS)[number];

export type NursingNotice = {
  /** 同じ事柄なら読み直しても同じ値（`{kind}:{clientId}[:{month}]`） */
  id: string;
  kind: NursingNoticeKind;
  /** missing = 無い・書いていない / expiring = 期限が近い / expired = 期限が切れた */
  state: "missing" | "expiring" | "expired";
  clientId: string;
  /** 利用者台帳を読めなければ「非公開」 */
  clientName: string;
  /** 報告書・計画書の月（YYYY-MM） */
  month: string | null;
  /** 指示書・保険証の期限（YYYY-MM-DD） */
  dueOn: string | null;
  /** 記録書Ⅱの件数（ほかは null） */
  count: number | null;
  mine: boolean;
};

export type NursingClientCheckKey = "instruction" | "plan" | "visit" | "insurance" | "report";
/** 対応状況の 1 行。none は今は求めていない・まだ無い、null は読む権限が無い */
export type NursingClientCheck = {
  key: NursingClientCheckKey;
  state: "todo" | "done" | "none" | null;
  /** 指示書・保険証の期限、次回の訪問日（YYYY-MM-DD） */
  date: string | null;
  /** 次回の訪問の開始時刻（HH:MM） */
  time: string | null;
  /** 計画書・報告書の月（YYYY-MM） */
  month: string | null;
};

export type NursingNotices = {
  /** 期限切れ → 期限の近い順 → 月の古い順 */
  notices: NursingNotice[];
  /** 読む権限が無く、調べられなかったもの */
  unavailable: NursingNoticeKind[];
  /** `clientId` を指定したときだけ（5 行・並びは固定） */
  checks: NursingClientCheck[] | null;
};
