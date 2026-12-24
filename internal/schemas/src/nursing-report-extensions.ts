import { z } from "zod";
import { NURSING_REPORT_LIMITS, NURSING_REPORT_PRINT_LIMITS, NURSING_PLAN_LIMITS } from "./nursing-paper-limits";
export const nursingReportKinds = ["kaigo", "iryo"] as const;
export type NursingReportKind = typeof nursingReportKinds[number];
export const nursingReportHygieneSchema = z.object({
  items: z.array(z.object({ name: z.string().max(100), frequency: z.string().max(100), amount: z.string().max(100) }).strict()).max(5),
  changeNeeded: z.enum(["yes", "no"]).optional(), changeDetail: z.string().max(180).optional(),
}).strict();
export type NursingReportHygiene = z.infer<typeof nursingReportHygieneSchema>;
export const nursingReportInformationSchema = z.array(z.object({ to: z.string().max(180), on: z.iso.date(), documentId: z.string().uuid().optional() }).strict()).max(5);
export const nursingReportEvaluationSchema = z.array(z.object({ index: z.number().int().min(0).max(99), problem: z.string().max(500), evaluation: z.string().max(500) }).strict()).max(100).refine(rows => new Set(rows.map(r => r.index)).size === rows.length, { message: "評価の行が重複しています" });
export const nursingReportSignersSchema = z.array(z.object({ staffId: z.string().uuid().optional(), title: z.string().max(20), name: z.string().max(30) }).strict()).max(2);
export const nursingReportExtensionShape = {
  reportKind: z.enum(nursingReportKinds).optional(), hygiene: nursingReportHygieneSchema.optional(),
  informationProvisions: nursingReportInformationSchema.optional(),
  planEvaluations: nursingReportEvaluationSchema.optional(), planExpectedUpdatedAt: z.iso.datetime({ offset: true }).optional(),
};
/** 旧来の自由記述を勝手に分解せず、構造化入力があるときだけ組み立てる。 */
export function composeNursingReportHygiene(h: NursingReportHygiene) {
  return { usage: h.items.map(r => [r.name, [r.frequency, r.amount && `使用量 ${r.amount}`].filter(Boolean).join("・")].filter(Boolean).join("：")).filter(Boolean).join("\n") || (h.changeNeeded === "no" ? "該当なし" : ""),
    changes: [h.changeNeeded && `変更の必要性：${h.changeNeeded === "yes" ? "有" : "無"}`, h.changeDetail ? `変更内容：${h.changeDetail}` : h.changeNeeded === "no" ? "変更内容：なし" : ""].filter(Boolean).join("／") };
}
export function composeNursingReportInformation(rows: z.infer<typeof nursingReportInformationSchema>) {
  return rows.map(r => `${r.to}（${Number(r.on.slice(5,7))}月${Number(r.on.slice(8,10))}日）`).join("\n");
}
export function validateNursingReportExtensions(v: { reportKind?: NursingReportKind; memo?: string; hygiene?: NursingReportHygiene; informationProvisions?: z.infer<typeof nursingReportInformationSchema>; planEvaluations?: unknown; planExpectedUpdatedAt?: string }, ctx: z.RefinementCtx) {
  if (v.hygiene) { const h = composeNursingReportHygiene(v.hygiene);
    if (h.usage.length > NURSING_REPORT_LIMITS.hygieneMaterialsUsage) ctx.addIssue({ code: "custom", path: ["hygiene"], message: "衛生材料の文が帳票の上限を超えています" });
    if (h.changes.length > NURSING_REPORT_PRINT_LIMITS.hygieneMaterialsChanges) ctx.addIssue({ code: "custom", path: ["hygiene"], message: "衛生材料の変更の文が帳票の上限を超えています" });
  }
  if (v.informationProvisions && composeNursingReportInformation(v.informationProvisions).length > NURSING_REPORT_PRINT_LIMITS.informationProvision) ctx.addIssue({ code: "custom", path: ["informationProvisions"], message: "情報提供の文が帳票の上限を超えています" });
  if (Array.isArray(v.planEvaluations) && v.planEvaluations.reduce((n:number,r: {evaluation?:string})=>n+(r.evaluation?.length??0),0) > NURSING_PLAN_LIMITS.evaluationTotal) ctx.addIssue({code:"custom",path:["planEvaluations"],message:`評価は合わせて${NURSING_PLAN_LIMITS.evaluationTotal}字以内`});
  if (v.planEvaluations && !v.planExpectedUpdatedAt) ctx.addIssue({ code: "custom", path: ["planExpectedUpdatedAt"], message: "計画書の更新日時が必要です" });
}
