import { z } from "zod";

export const getNursingHomeQuerySchema = z.object({
  facilityId: z.string().uuid(),
  date: z.string().date(),
});

export type GetNursingHomeQuery = z.infer<typeof getNursingHomeQuerySchema>;

/**
 * AI が作って、まだ人が確かめていないもの（`GET /nursing/ai-drafts`・ホームの `aiDrafts`）。
 * 事業所か利用者のどちらかで絞る（両方省くと読める範囲すべて）。`limit` は返す件数の上限（`total` は上限の前の件数）。
 */
export const listNursingAiDraftsQuerySchema = z.object({
  facilityId: z.string().uuid().optional(),
  clientId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});
export type ListNursingAiDraftsQuery = z.infer<typeof listNursingAiDraftsQuerySchema>;

/**
 * 1 件。確かめる操作はどれも業務の操作で、済めば並ばなくなる。
 * - `intake` … AI の文案を残した記録書Ⅰの下書き（提出すると消える）
 * - `report` … AI の文案のまま直していない欄がある、未発行で未確認の報告書。利用者 × 月で 1 件（確認済みにすると消える）
 * `updatedAt` は元の書類の最終更新（ISO）。`clientName` は利用者台帳を読めなければ「非公開」。
 */
export type NursingAiDraft = { clientId: string; clientName: string; updatedAt: string } & (
  | { kind: "intake"; intakeId: string; firstVisitDate: string | null }
  | { kind: "report"; month: string }
);
export type NursingAiDrafts = { total: number; items: NursingAiDraft[] };

export const NURSE_VISIT_GAP_NOTICE_DAYS = 80;
export const NURSE_VISIT_GAP_OVERDUE_DAYS = 90;
export type NursingHomeVisit = {
  id: string; clientId: string; clientName: string; serviceDate: string;
  startTime: string | null; endTime: string | null; status: string;
  serviceTypeCode: string; visitKind: string; emergency: boolean;
  providerCount: number; recordId: string | null; recordStatus?: "draft" | "final" | null;
};
export type NursingHomeOncall = { id: string; staffName: string; shiftCode: string; shiftLabel?: string | null; startsAt: string; endsAt: string };
export type NursingHome = {
  viewerName: string;
  /** 今日の訪問。`null` は表示権限が無い（schedule:read が無い）。0 件（`[]`）とは区別する */
  visits: NursingHomeVisit[] | null;
  /** 今夜の当番。`null` は表示権限が無い（staff:read が無い）。当番がいない（`[]`）とは区別する */
  oncall: NursingHomeOncall[] | null;
  /**
   * やることの件数。`null` は表示権限が無い（訪問の予定・実績 = schedule:read が無ければ `missingRecords`、
   * 報告書 = care-plan:read か schedule:read のどちらかが無ければ `missingReports`、
   * 臨床台帳 = clinical-record:read が無ければ `expiringInstructions`、
   * 訪問の予定・実績 = schedule:read が無ければ `nurseVisitGaps`）。0 件とは区別する。
   * `nurseVisitGaps` = 今月リハ職の訪問がある利用者のうち、看護職員の最後の訪問から目安の日数を過ぎた人数。
   */
  todos: { missingRecords: number | null; missingReports: number | null; expiringInstructions: number | null; nurseVisitGaps: number | null };
  /**
   * AI が作って、まだ人が確かめていないもの（新しい順・上限 20 件）。`null` は表示権限が無い
   * （記録書Ⅰ・報告書は care-plan:read が無ければ null）。
   */
  aiDrafts: NursingAiDrafts | null;
};
