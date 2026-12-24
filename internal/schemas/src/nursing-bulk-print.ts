import { z } from "zod";
import { ENVELOPE_KINDS, ENVELOPE_SIZES } from "./api/forms";

/** 1 回の印刷の上限（書類の件数・封筒は宛先の数）。PDF の Lambda の時間に合わせる */
export const NURSING_BULK_PRINT_MAX = 100;

/** 印刷できる書類。並びは 1 人分の中の書類の順 */
export const nursingBulkPrintDocuments = ["plan", "report", "instruction_request"] as const;
export type NursingBulkPrintDocument = (typeof nursingBulkPrintDocuments)[number];
export const nursingBulkPrintDocumentLabels: Record<NursingBulkPrintDocument, string> = {
  plan: "計画書",
  report: "報告書",
  instruction_request: "指示書の依頼",
};

/** 宛先。主治医向け・ケアマネ向けのどちらか 1 つ */
export const nursingBulkPrintRecipients = ["doctor", "care_manager"] as const;
export type NursingBulkPrintRecipient = (typeof nursingBulkPrintRecipients)[number];

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

/** GET /nursing/bulk-print/candidates の query */
export const listNursingBulkPrintCandidatesQuerySchema = z.object({
  facilityId: z.string().uuid(),
  month,
  to: z.enum(nursingBulkPrintRecipients).default("doctor"),
});
export type ListNursingBulkPrintCandidatesQuery = z.infer<typeof listNursingBulkPrintCandidatesQuerySchema>;

/** POST /nursing/bulk-print/pdf の本文。書類（documents）と封筒（envelope）はどちらか 1 つ */
export const renderNursingBulkPrintSchema = z
  .object({
    facilityId: z.string().uuid(),
    month,
    to: z.enum(nursingBulkPrintRecipients).default("doctor"),
    documents: z.array(z.enum(nursingBulkPrintDocuments)).min(1).max(nursingBulkPrintDocuments.length).optional(),
    /** 封筒。書類と用紙の大きさが違うので単独で刷る。位置の調整は端末に保存した値（mm） */
    envelope: z
      .object({
        size: z.enum(ENVELOPE_SIZES).default("naga3"),
        kind: z.enum(ENVELOPE_KINDS).default("send"),
        enclosure: z.string().trim().max(20).optional(),
        offset: z.object({ xMm: z.number().min(-20).max(20), yMm: z.number().min(-20).max(20) }).default({ xMm: 0, yMm: 0 }),
      })
      .optional(),
    copies: z.record(z.string().uuid(), z.number().int().min(1).max(NURSING_BULK_PRINT_MAX)).optional(),
    clientIds: z.array(z.string().uuid()).min(1).max(NURSING_BULK_PRINT_MAX),
  })
  .superRefine((v, ctx) => {
    const ids = new Set(v.clientIds);
    if (ids.size !== v.clientIds.length || Object.keys(v.copies ?? {}).some(id => !ids.has(id)) ||
        v.clientIds.reduce((sum, id) => sum + (v.copies?.[id] ?? 1), 0) > NURSING_BULK_PRINT_MAX)
      ctx.addIssue({ code: "custom", path: ["copies"], message: "対象者と印刷部数を確認してください" });
    if (!v.documents === !v.envelope) ctx.addIssue({ code: "custom", path: ["documents"], message: "書類か封筒のどちらかを選んでください" });
  });
export type RenderNursingBulkPrintInput = z.infer<typeof renderNursingBulkPrintSchema>;

/**
 * 書類を印刷に含めない理由。
 *   - `none` … 書類が無い（その月の報告書・有効な計画書・指示書）
 *   - `draft` … 書きかけ（計画書は期間・目標・課題、報告書は病状と看護の内容がそろっていない）
 *   - `unreadable` … 書類を読む権限が無い
 *   - `not_due` … 指示書の期限まで 14 日より先（`date` = 期限）。これだけは `printable: true` と一緒に付く（出せるが、まだ先の印）
 *   - `no_care_manager` … ケアマネ向けだが担当ケアマネがいない
 *   - `doctor_only` … 指示書の依頼は主治医向けだけ
 */
export const nursingBulkPrintReasons = ["none", "draft", "unreadable", "not_due", "no_care_manager", "doctor_only"] as const;
export type NursingBulkPrintReason = (typeof nursingBulkPrintReasons)[number];
export const nursingBulkPrintReasonLabels: Record<NursingBulkPrintReason, string> = {
  none: "なし",
  draft: "書きかけ",
  unreadable: "権限なし",
  not_due: "期限まで余裕あり",
  no_care_manager: "ケアマネなし",
  doctor_only: "主治医向けだけ",
};

export type NursingBulkPrintDocState = {
  /** 書類の ID（計画書・報告書。依頼書は無い） */
  id: string | null;
  written?: boolean;
  printable: boolean;
  reason: NursingBulkPrintReason | null;
  /** 状態の補足（報告書の段階 issued / done・計画書の期間の終わり・指示書の期限） */
  stage?: string | null;
  date?: string | null;
};

export type NursingBulkPrintCandidate = {
  clientId: string;
  clientName: string;
  /** 宛先（主治医向けなら医療機関・医師、ケアマネ向けなら居宅介護支援事業所・ケアマネ）。未登録なら null */
  addressee: { organization: string | null; person: string | null } | null;
  /** 宛先を読む権限が無い（clinical-record / care-office の read が無い） */
  addresseeUnreadable: boolean;
  /** 計画書。sent = 選んだ宛先の提出日がある */
  plan: NursingBulkPrintDocState & { sent: boolean };
  /** 報告書。`sent` = 選んだ宛先について送付済み */
  report: NursingBulkPrintDocState & { sent: boolean };
  instructionRequest: NursingBulkPrintDocState;
};
