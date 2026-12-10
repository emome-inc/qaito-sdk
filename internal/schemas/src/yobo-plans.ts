import { z } from "zod";
import { careLevelSchema, dementiaLevelValues, physicalDisabilityLevelValues } from "./care-certifications";

const text = (max = 2000) => z.string().max(max);
const date = z.string().date();

/** アセスメント領域（4 つ・様式の順） */
export const YOBO_AREAS = [
  { key: "movement", label: "運動・移動について" },
  { key: "dailyLife", label: "日常生活（家庭生活）について" },
  { key: "social", label: "社会参加、対人関係・コミュニケーションについて" },
  { key: "health", label: "健康管理について" },
] as const;
export type YoboAreaKey = (typeof YOBO_AREAS)[number]["key"];

/** 1 つの領域の欄（現在の状況・本人と家族の意欲や意向・領域の課題） */
const yoboAreaSchema = z.object({
  current: text().optional(),
  intention: text().optional(),
  issue: text().optional(),
  /** 領域に課題があるか（様式の「□有 □無」） */
  hasIssue: z.boolean().optional(),
});
export const yoboAreasSchema = z
  .object({ movement: yoboAreaSchema, dailyLife: yoboAreaSchema, social: yoboAreaSchema, health: yoboAreaSchema })
  .partial();

/** 総合的課題の 1 行（課題・目標と具体策の提案・具体策への意向・目標） */
const yoboIssueRowSchema = z.object({
  issue: text().optional(),
  proposal: text().optional(),
  intention: text().optional(),
  goal: text().optional(),
});

/** 支援計画の 1 行（目標ごと・ケアプランデータ連携の UPYOBO_SUB と同じ単位） */
const yoboSupportRowSchema = z.object({
  /** どの目標の行か（総合的課題の行の番号・1 から） */
  goalNo: z.number().int().min(1).max(20).optional(),
  /** 目標についての支援のポイント */
  point: text().optional(),
  /** 本人等のセルフケアや家族の支援、インフォーマルサービス */
  selfCare: text().optional(),
  /** 介護保険サービスまたは地域支援事業 */
  service: text().optional(),
  /** サービス種別 */
  serviceType: text(200).optional(),
  /** 事業所（名前） */
  provider: text(200).optional(),
  /** 期間 */
  period: text(200).optional(),
});

/** 基本チェックリストの該当数（運動・栄養・口腔・閉じこもり・物忘れ・うつ）。「該当数／項目数」の分子 */
export const yoboChecklistCountsSchema = z
  .object({
    movement: z.number().int().min(0).max(5),
    nutrition: z.number().int().min(0).max(2),
    oral: z.number().int().min(0).max(3),
    withdrawal: z.number().int().min(0).max(2),
    memory: z.number().int().min(0).max(3),
    depression: z.number().int().min(0).max(5),
  })
  .partial();

export const YOBO_CREATION_KINDS = ["initial", "referral", "continuing"] as const;
export const YOBO_CERTIFICATION_STATES = ["certified", "applying"] as const;
export const YOBO_SUPPORT_LEVELS = ["support1", "support2", "jigyo_taisho"] as const;
export const YOBO_PLAN_STATUSES = ["draft", "done"] as const;
export const YOBO_PLAN_STATUS_LABELS: Record<(typeof YOBO_PLAN_STATUSES)[number], string> = { draft: "下書き", done: "確定" };

const yoboPlanFields = {
  facilityId: z.string().uuid().optional(),
  status: z.enum(YOBO_PLAN_STATUSES).optional(),
  planDate: date.optional(),
  firstPlanDate: date.optional(),
  creationKind: z.enum(YOBO_CREATION_KINDS).optional(),
  certificationState: z.enum(YOBO_CERTIFICATION_STATES).optional(),
  supportLevel: z.enum(YOBO_SUPPORT_LEVELS).optional(),
  certifiedOn: date.optional(),
  certValidFrom: date.optional(),
  certValidUntil: date.optional(),
  plannerName: text(200).optional(),
  /** 委託の場合: 計画作成事業者・事業所名・所在地 */
  entrustOfficeName: text(200).optional(),
  entrustOfficeAddress: text(500).optional(),
  /** 担当の地域包括支援センター */
  houkatsuCenterName: text(200).optional(),
  /** 目標とする生活（1 日・1 年） */
  goalDaily: text().optional(),
  goalYearly: text().optional(),
  areas: yoboAreasSchema.optional(),
  issues: z.array(yoboIssueRowSchema).max(20).optional(),
  supports: z.array(yoboSupportRowSchema).max(40).optional(),
  /** 健康状態について（主治医意見書・健診結果・観察結果等を踏まえた留意点） */
  healthNotes: text().optional(),
  /** 妥当な支援の実施に向けた方針（本来行うべき支援が実施できない場合） */
  fallbackPolicy: text().optional(),
  /** 総合的な方針（生活不活発病の改善・予防のポイント） */
  overallPolicy: text().optional(),
  checklistCounts: yoboChecklistCountsSchema.optional(),
  /** 地域包括支援センターの意見（介護予防支援を委託したときの、委託元の地域包括支援センターの確認） */
  officeOpinion: text().optional(),
  confirmedOn: date.optional(),
  /** 計画への同意（日・署名した人） */
  consentedOn: date.optional(),
  consentedBy: text(200).optional(),
};

/** POST /kyotaku-plan/clients/:client_id/yobo-plans */
export const createYoboPlanApiSchema = z.object(yoboPlanFields);
/** PATCH /kyotaku-plan/yobo-plans/:id（渡したキーだけ・null = 空にする） */
export const updateYoboPlanApiSchema = z.object(nullishAll(yoboPlanFields, ["facilityId"]));
export type CreateYoboPlanApi = z.infer<typeof createYoboPlanApiSchema>;
export type UpdateYoboPlanApi = z.infer<typeof updateYoboPlanApiSchema>;

/** 目標ごとの評価の 1 行 */
const yoboEvaluationGoalSchema = z.object({
  goal: text().optional(),
  period: text(200).optional(),
  /** 目標の達成状況 */
  achievement: text().optional(),
  /** 目標の達成／未達成 */
  achieved: z.boolean().optional(),
  /** 目標達成しない原因（本人・家族の意見） */
  reasonClient: text().optional(),
  /** 目標達成しない原因（計画作成者の評価） */
  reasonPlanner: text().optional(),
  /** 今後の方針 */
  nextPolicy: text().optional(),
});

export const YOBO_PLAN_DECISIONS = ["continue", "change", "end"] as const;
/** プランを終えたあとの区分（介護給付・予防給付・介護予防・生活支援サービス事業・一般介護予防事業・終了） */
export const YOBO_NEXT_CATEGORIES = ["kaigo", "yobo", "jigyo", "ippan", "end"] as const;

const yoboEvaluationFields = {
  facilityId: z.string().uuid().optional(),
  yoboPlanId: z.string().uuid().optional(),
  evaluatedOn: date.optional(),
  plannerName: text(200).optional(),
  goals: z.array(yoboEvaluationGoalSchema).max(20).optional(),
  overallPolicy: text().optional(),
  /** 介護予防支援事業者意見 */
  officeOpinion: text().optional(),
  planDecision: z.enum(YOBO_PLAN_DECISIONS).optional(),
  nextCategory: z.enum(YOBO_NEXT_CATEGORIES).optional(),
};
/** POST /kyotaku-plan/clients/:client_id/yobo-evaluations */
export const createYoboEvaluationApiSchema = z.object(yoboEvaluationFields);
/** PATCH /kyotaku-plan/yobo-evaluations/:id */
export const updateYoboEvaluationApiSchema = z.object(nullishAll(yoboEvaluationFields, ["facilityId"]));
export type CreateYoboEvaluationApi = z.infer<typeof createYoboEvaluationApiSchema>;
export type UpdateYoboEvaluationApi = z.infer<typeof updateYoboEvaluationApiSchema>;

export const YOBO_CONSULT_ROUTES = ["visit", "phone", "other"] as const;
export const YOBO_CONSULT_KINDS = ["initial", "repeat"] as const;
export const YOBO_CURRENT_PLACES = ["home", "hospital", "facility"] as const;

/** 1 日の過ごし方の 1 行（時刻・本人・介護者・家族） */
const yoboDailyScheduleRowSchema = z.object({
  time: text(20).optional(),
  self: text(500).optional(),
  caregiver: text(500).optional(),
});
/** 現病歴・既往歴の 1 行 */
const yoboMedicalHistoryRowSchema = z.object({
  date: text(40).optional(),
  disease: text(200).optional(),
  institution: text(200).optional(),
  doctor: text(200).optional(),
  course: text().optional(),
  /** 治療中（true）・経過観察中・その他は course に書く */
  treating: z.boolean().optional(),
});
/** 現在利用しているサービス（公的・非公的）の 1 行 */
const yoboCurrentServiceRowSchema = z.object({
  kind: z.enum(["public", "private"]).optional(),
  name: text(500).optional(),
});
/** 緊急連絡先の 1 行 */
const yoboEmergencyContactRowSchema = z.object({
  name: text(200).optional(),
  relation: text(100).optional(),
  phone: text(40).optional(),
  address: text(500).optional(),
});

const yoboBasicInfoFields = {
  facilityId: z.string().uuid().optional(),
  /** 相談受付から起こすとき（来所者・相談日・経路を写す） */
  intakeId: z.string().uuid().optional(),
  writtenOn: date.optional(),
  writerName: text(200).optional(),
  consultOn: date.optional(),
  consultRoute: z.enum(YOBO_CONSULT_ROUTES).optional(),
  consultKind: z.enum(YOBO_CONSULT_KINDS).optional(),
  currentPlace: z.enum(YOBO_CURRENT_PLACES).optional(),
  /** 障害等の認定（身障・療育・精神・難病 等） */
  disabilityCertification: text(500).optional(),
  /** 障害高齢者の日常生活自立度（番号は介護認定と同じ・作るときに今の認定から写す・0765） */
  physicalDisabilityLevel: z.enum(physicalDisabilityLevelValues).optional(),
  /** 認知症高齢者の日常生活自立度（番号は介護認定と同じ・0765） */
  dementiaDailyLivingLevel: z.enum(dementiaLevelValues).optional(),
  /** 前回の介護度（作るときに 1 つ前の認定から写す・0765） */
  previousCareLevel: careLevelSchema.optional(),
  housing: text().optional(),
  economy: text().optional(),
  visitorName: text(200).optional(),
  visitorRelation: text(100).optional(),
  emergencyContacts: z.array(yoboEmergencyContactRowSchema).max(5).optional(),
  /** 家族構成・家族関係 */
  family: text().optional(),
  /** 今までの生活 */
  lifeHistory: text().optional(),
  /** 現在の生活状況（どんな暮らしを送っているか） */
  currentLife: text().optional(),
  dailySchedule: z.array(yoboDailyScheduleRowSchema).max(30).optional(),
  hobbies: text().optional(),
  /** 友人・地域との関係 */
  community: text().optional(),
  medicalHistory: z.array(yoboMedicalHistoryRowSchema).max(20).optional(),
  currentServices: z.array(yoboCurrentServiceRowSchema).max(20).optional(),
  /** 個人情報の第三者提供への同意 */
  thirdPartyConsent: z.boolean().optional(),
  thirdPartyConsentOn: date.optional(),
};
/** POST /kyotaku-plan/clients/:client_id/yobo-basic-infos */
export const createYoboBasicInfoApiSchema = z.object(yoboBasicInfoFields);
/** PATCH /kyotaku-plan/yobo-basic-infos/:id（相談受付から起こすのは作るときだけ） */
export const updateYoboBasicInfoApiSchema = z.object(nullishAll(yoboBasicInfoFields, ["facilityId", "intakeId"]));
export type CreateYoboBasicInfoApi = z.infer<typeof createYoboBasicInfoApiSchema>;
export type UpdateYoboBasicInfoApi = z.infer<typeof updateYoboBasicInfoApiSchema>;

/** 作るときの欄を、直すとき用に nullish にする（omit のキーは直せない） */
function nullishAll<T extends Record<string, z.ZodTypeAny>, K extends keyof T & string>(
  fields: T,
  omit: readonly K[],
): { [P in Exclude<keyof T, K>]: z.ZodNullable<T[P]> } {
  const out: Record<string, z.ZodTypeAny> = {};
  for (const [k, v] of Object.entries(fields)) {
    if ((omit as readonly string[]).includes(k)) continue;
    out[k] = v.nullable();
  }
  return out as { [P in Exclude<keyof T, K>]: z.ZodNullable<T[P]> };
}
