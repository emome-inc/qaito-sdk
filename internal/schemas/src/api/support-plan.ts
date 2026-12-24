import { z } from "zod";
import { partialForUpdate } from "../partial-for-update";

const day = z.string().date();
const text = (max: number) => z.string().max(max);

/** 個別支援会議への本人の参加（同席 / テレビ電話など / そのほかの方法で意向を確かめた） */
export const SUPPORT_PLAN_MEETING_ATTENDANCE = ["attended", "remote", "other"] as const;

/** 課題ごとの行 */
export const supportPlanGoalApiSchema = z.object({
  need: text(1000).optional(),
  goal: text(1000).optional(),
  dueOn: day.optional(),
  support: text(2000).optional(),
  provider: text(200).optional(),
  frequency: text(200).optional(),
});

export const createSupportPlanApiSchema = z.object({
  clientId: z.string().guid(),
  /** 計画を作る事業所。省けば作業中の事業所 → 利用者の今の事業所 */
  facilityId: z.string().guid().optional(),
  clientWishes: text(5000).nullish(),
  familyWishes: text(5000).nullish(),
  overallPolicy: text(5000).nullish(),
  /** 省けば、始まりは作った日・終わりはその 6 か月あと */
  effectiveFrom: day.optional(),
  effectiveUntil: day.optional(),
  createdOn: day.nullish(),
  serviceManagerId: z.string().guid().nullish(),
  assessedOn: day.nullish(),
  assessmentSummary: text(5000).nullish(),
  longGoal: text(2000).nullish(),
  longGoalDueOn: day.nullish(),
  shortGoal: text(2000).nullish(),
  shortGoalDueOn: day.nullish(),
  goals: z.array(supportPlanGoalApiSchema).max(20).optional(),
  considerations: text(5000).nullish(),
  meetingOn: day.nullish(),
  meetingAttendance: z.enum(SUPPORT_PLAN_MEETING_ATTENDANCE).nullish(),
  meetingAbsenceReason: text(1000).nullish(),
  meetingAttendees: text(1000).nullish(),
  meetingNotes: text(5000).nullish(),
  explainedOn: day.nullish(),
  consentedOn: day.nullish(),
  consentedBy: text(200).nullish(),
  deliveredToClientOn: day.nullish(),
  deliveredToConsultantOn: day.nullish(),
});

/** 送った項目だけ変わる（null は空に戻す）。利用者と事業所は変えられない */
export const updateSupportPlanApiSchema = partialForUpdate(createSupportPlanApiSchema.omit({ clientId: true, facilityId: true }));

/** 人が変えられるのは下書き → 確定だけ */
export const updateSupportPlanStatusApiSchema = z.object({ status: z.enum(["approved"]) });

export type SupportPlanGoalApi = z.infer<typeof supportPlanGoalApiSchema>;
export type CreateSupportPlanApiInput = z.input<typeof createSupportPlanApiSchema>;
export type UpdateSupportPlanApiInput = z.input<typeof updateSupportPlanApiSchema>;
