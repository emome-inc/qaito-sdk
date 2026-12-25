import { z } from "zod";
import { recordFacilityIdField } from "./api/record-facility";
import { FORM_AI_BUCKETS, UNUSED_REASONS } from "./form-ai";

export const CARE_PLAN_MATERIAL_PURPOSES = ["plan", "evaluation"] as const;
/** 行を指す材料（1 つの行が 1 つの材料） */
export const CARE_PLAN_ROW_MATERIAL_KINDS = [
  "kyotaku_plan",
  "dayservice_plan",
  "plan_evaluation",
  "assessment",
  "interest_check",
  "life_function_check",
  "life_submission",
] as const;
/** 期間で持つ材料（行が多いので行を指さない） */
export const CARE_PLAN_PERIOD_MATERIAL_KINDS = ["care_record", "training_record", "clinical"] as const;
export const CARE_PLAN_MATERIAL_KINDS = [...CARE_PLAN_ROW_MATERIAL_KINDS, ...CARE_PLAN_PERIOD_MATERIAL_KINDS] as const;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** 材料 1 つ。行の材料は row_id、期間の材料は period_from / period_to を持つ */
export const carePlanMaterialSelectionSchema = z
  .object({
    kind: z.enum(CARE_PLAN_MATERIAL_KINDS),
    row_id: z.string().uuid().nullable().optional(),
    period_from: day.nullable().optional(),
    period_to: day.nullable().optional(),
  })
  .refine(
    (m) =>
      (CARE_PLAN_ROW_MATERIAL_KINDS as readonly string[]).includes(m.kind)
        ? !!m.row_id && !m.period_from && !m.period_to
        : !m.row_id && !!m.period_from && !!m.period_to && m.period_from <= m.period_to,
    { message: "材料の指定が不正です" },
  );

/** PUT /care-plan/plans/:id/materials — その用途の材料を全部入れ替える（空なら材料なし） */
export const replaceCarePlanMaterialsSchema = z.object({
  purpose: z.enum(CARE_PLAN_MATERIAL_PURPOSES),
  materials: z.array(carePlanMaterialSelectionSchema).max(100),
});
export type ReplaceCarePlanMaterialsInput = z.infer<typeof replaceCarePlanMaterialsSchema>;

/** GET /care-plan/plans/:id/materials?purpose= */
export const carePlanMaterialsQuerySchema = z.object({
  purpose: z.enum(CARE_PLAN_MATERIAL_PURPOSES).default("plan"),
});

/** 材料を選んでから作る計画書の種類（材料を持つ種類だけ） */
export const CARE_PLAN_NEW_PLAN_TYPES = ["tsusho", "kunren"] as const;

export const newCarePlanMaterialsQuerySchema = z.object({
  plan_type: z.enum(CARE_PLAN_NEW_PLAN_TYPES),
  /** 元にするケアプラン（同じ利用者の未削除の行）。省けば今のケアプラン */
  base_care_plan_id: z.string().uuid().optional(),
  /** 計画書を書く通所の事業所。版は事業所ごとに数えるので、前の版はこの事業所の物から選ぶ。省けば、計画書が 1 か所にだけ在るときはそれ（2 か所以上なら 400） */
  facility_id: z.string().uuid().optional(),
});
export type NewCarePlanMaterialsQuery = z.infer<typeof newCarePlanMaterialsQuerySchema>;

/** POST /care-plan/clients/:client_id/new-plan — 材料を選んで計画書の下書きを作る（次の版なら確定の最新版を写す） */
export const createClientCarePlanSchema = z.object({
  plan_type: z.enum(CARE_PLAN_NEW_PLAN_TYPES),
  /** 元にするケアプラン。新しい計画書のときだけ使う（次の版は前の版を写すときに今のケアプランへ寄せる） */
  base_care_plan_id: z.string().uuid().optional(),
  /**
   * 計画書を書く通所の事業所（利用者が所属し、呼んだ人の範囲にあるもの。通所でなければ 400）。省けば作業中の事業所、
   * それが通所でなければ利用者の通所の所属が 1 つのときだけそれ（決まらなければ 400）。次の版は前の版の事業所のまま
   */
  facility_id: recordFacilityIdField,
  materials: z.array(carePlanMaterialSelectionSchema).max(100),
});
export type CreateClientCarePlanInput = z.infer<typeof createClientCarePlanSchema>;

/** 下書きの元の種類。行を指すものだけ（病名・服薬なども 1 行ずつ） */
export const CARE_PLAN_DRAFT_SOURCE_KINDS = [
  "kyotaku_plan",
  "dayservice_plan",
  "plan_evaluation",
  "assessment",
  "interest_check",
  "life_function_check",
  "life_submission",
  "care_record",
  "training_record",
  "diagnosis",
  "medication",
  "medical_note",
  "instruction",
  "hospitalization",
] as const;
export type CarePlanDraftSourceKind = (typeof CARE_PLAN_DRAFT_SOURCE_KINDS)[number];

/** PUT /care-plan/materials/:plan_id/draft-sources — 下書きを採って保存したときに 1 度だけ送る（下書きの応答の used） */
export const saveCarePlanDraftSourcesSchema = z.object({
  purpose: z.enum(CARE_PLAN_MATERIAL_PURPOSES).default("plan"),
  sources: z
    .array(
      z.object({
        kind: z.enum(CARE_PLAN_DRAFT_SOURCE_KINDS),
        /** 評価の下書きの「期間のまとめ」（介護記録・機能訓練の記録）だけ、行を指さないので null */
        row_id: z.string().uuid().nullable(),
        /** current = 今の事実 / history = 経過 / unused = 使わなかった */
        bucket: z.enum(FORM_AI_BUCKETS),
        reason: z.enum(UNUSED_REASONS).nullable().optional(),
        /** この記録を根拠にした欄の name（`draftSourceRows` が作る） */
        fields: z.array(z.string().min(1).max(80)).max(60).default([]),
      }),
    )
    .max(1000),
  /** AI の直しで一部の欄だけを採ったとき、その欄の name。ほかの欄の元は前に残した物を残す。省くと全部を入れ替える */
  edited_fields: z.array(z.string().min(1).max(80)).min(1).max(60).optional(),
});
export type SaveCarePlanDraftSourcesInput = z.input<typeof saveCarePlanDraftSourcesSchema>;
