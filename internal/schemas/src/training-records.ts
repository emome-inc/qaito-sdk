import { z } from "zod";
import { partialForUpdate } from "./partial-for-update";
import { NOT_DONE_REASON_KEYS } from "./regulatory/__generated__/keys";

/** 目標領域（機能訓練 3 領域: LIFE 対応） */
export const goalDomainOptions = [
  { value: "body_function", label: "身体機能" },
  { value: "activity",      label: "活動" },
  { value: "participation", label: "参加" },
] as const;
export type GoalDomain = (typeof goalDomainOptions)[number]["value"];

/** 達成度 */
export const achievementOptions = [
  { value: "achieved",        label: "達成" },
  { value: "partial",         label: "一部達成" },
  { value: "not_achieved",    label: "未達成" },
  { value: "not_implemented", label: "未実施" },
] as const;
export type Achievement = (typeof achievementOptions)[number]["value"];

export function isTrainingPerformed(achievement: string | null | undefined): boolean {
  return achievement !== "not_implemented";
}

/** 達成度の表示名（未知の値・空は null）。一覧の補足に出すときに使う。 */
export function achievementLabelOf(achievement: string | null | undefined): string | null {
  return achievementOptions.find((o) => o.value === achievement)?.label ?? null;
}

export const vitalSnapshotSchema = z.object({
  bp_systolic:   z.number().int().min(0).max(300).nullable().optional(),
  bp_diastolic:  z.number().int().min(0).max(200).nullable().optional(),
  pulse:         z.number().int().min(0).max(300).nullable().optional(),
  temp_celsius:  z.number().min(30).max(45).nullable().optional(),
  spo2:          z.number().int().min(0).max(100).nullable().optional(),
  weight_kg:     z.number().min(0).max(999).nullable().optional(),
  memo:          z.string().max(500).optional(),
}).strict();

export type VitalSnapshot = z.infer<typeof vitalSnapshotSchema>;

export const createTrainingRecordSchema = z.object({
  clientId:        z.string().uuid(),
  facilityId:      z.string().uuid().optional(),
  trainerId:       z.string().uuid().optional(),
  carePlanId:      z.string().uuid().optional(),
  serviceDate:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD 形式で入力してください"),
  serviceCategory: z.string().default("kaigo_hoken"),
  serviceTypeCode: z.string().max(2).optional(),
  goalDomain:      z.enum(["body_function", "activity", "participation"]).optional(),
  programName:     z.string().max(200).default(""),
  trainingMethod:  z.string().max(200).optional(),
  durationMin:     z.number().int().min(1).max(480).optional(),
  unitCount:       z.number().int().min(0).max(999).optional(),
  achievement:     z.enum(["achieved", "partial", "not_achieved", "not_implemented"]).optional(),
  achievementNote: z.string().max(1000).optional(),
  vitalBefore:     vitalSnapshotSchema.optional(),
  vitalAfter:      vitalSnapshotSchema.optional(),
  lifeFormCode:    z.string().max(8).optional(),
  lifeLinked:      z.boolean().optional(),
  memo:            z.string().max(2000).optional(),
  templateId:      z.string().uuid().optional(),
  extraData:       z.record(z.string(), z.unknown()).optional(),
  exerciseMenuId:  z.string().uuid().optional(),
  notDoneReason:   z.enum(NOT_DONE_REASON_KEYS).optional().nullable(),
});

export type CreateTrainingRecordInput = z.infer<typeof createTrainingRecordSchema>;

export const updateTrainingRecordSchema = partialForUpdate(
  createTrainingRecordSchema.omit({ clientId: true }),
);

export type UpdateTrainingRecordInput = z.infer<typeof updateTrainingRecordSchema>;

export const trainingRecordIdParamSchema = z.object({
  id: z.string().uuid(),
});

/** ボードから作る運動の種目名 */
export const BOARD_EXERCISE_PROGRAMS = { hand: "手の運動", foot: "足の運動", both: "手足の運動" } as const;

export type BoardExerciseKind = "hand" | "foot" | "both" | "cancelled" | "other";

export function boardExerciseKind(r: { programName: string | null; achievement: string | null }): BoardExerciseKind {
  if (!isTrainingPerformed(r.achievement)) return "cancelled";
  if (r.programName === BOARD_EXERCISE_PROGRAMS.hand) return "hand";
  if (r.programName === BOARD_EXERCISE_PROGRAMS.foot) return "foot";
  if (r.programName === BOARD_EXERCISE_PROGRAMS.both) return "both";
  return "other";
}

export const FUNCTION_TRAINING_LINK_KIND = "function_training_link";

/** 生活機能向上連携の機能訓練の行か（extra_data.kind） */
export function isFunctionTrainingLinkRecord(extraData: unknown): boolean {
  return typeof extraData === "object" && extraData !== null && (extraData as Record<string, unknown>).kind === FUNCTION_TRAINING_LINK_KIND;
}

/** 生活機能向上連携の機能訓練の工程が埋まるか: 時間（duration_min ≥ 1）・内容（program_name）・担当者（trainer_id）の 3 つ */
export function isFunctionTrainingLinkFilled(r: {
  extraData?: unknown;
  durationMin?: number | null;
  programName?: string | null;
  trainerId?: string | null;
}): boolean {
  return (
    isFunctionTrainingLinkRecord(r.extraData) &&
    (r.durationMin ?? 0) >= 1 &&
    (r.programName ?? "").trim() !== "" &&
    typeof r.trainerId === "string" &&
    r.trainerId !== ""
  );
}

export const REHAB_PLAN_TRAINING_KIND = "rehab_plan_training";

/** 行った人の職種（医師か、医師の指示を受けた理学療法士・作業療法士・言語聴覚士）。`extra_data.practitioner_role` */
export const rehabPractitionerRoleValues = ["doctor", "pt", "ot", "st"] as const;
export type RehabPractitionerRole = (typeof rehabPractitionerRoleValues)[number];

/** 個別機能訓練ではない訓練の行の種類（null = 個別機能訓練の行）。読む所はどれもこれで分ける */
export type SeparateTrainingKind = typeof FUNCTION_TRAINING_LINK_KIND | typeof REHAB_PLAN_TRAINING_KIND;
export function separateTrainingKind(extraData: unknown): SeparateTrainingKind | null {
  if (typeof extraData !== "object" || extraData === null) return null;
  const kind = (extraData as Record<string, unknown>).kind;
  return kind === FUNCTION_TRAINING_LINK_KIND || kind === REHAB_PLAN_TRAINING_KIND ? kind : null;
}

/** リハビリテーションの工程が埋まるか: 内容（program_name）・行った人（trainer_id）・その職種の 3 つ */
export function isRehabPlanTrainingFilled(r: { extraData?: unknown; programName?: string | null; trainerId?: string | null }): boolean {
  return (
    separateTrainingKind(r.extraData) === REHAB_PLAN_TRAINING_KIND &&
    (r.programName ?? "").trim() !== "" &&
    typeof r.trainerId === "string" &&
    r.trainerId !== "" &&
    (rehabPractitionerRoleValues as readonly unknown[]).includes((r.extraData as Record<string, unknown>).practitioner_role)
  );
}

/** 個別機能訓練の加算に数える行か（算定対象の印があり、生活機能向上連携・リハビリテーションの行でない）。請求の集め・工程の判定が同じ 1 本を使う */
export function countsAsIndividualTraining(r: { additionEligible: boolean | null; extraData?: unknown }): boolean {
  return r.additionEligible === true && separateTrainingKind(r.extraData) === null;
}
