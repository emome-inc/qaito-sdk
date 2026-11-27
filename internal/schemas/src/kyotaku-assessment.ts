import { z } from "zod";
import { independenceDementiaOptions, independenceMobilityOptions } from "./assessment";
import { careLevelOptions } from "./shared-options";

export type KyotakuAssessmentFieldKind = "text" | "number" | "choice";

export type KyotakuAssessmentField = {
  readonly key: string;
  readonly label: string;
  readonly kind: KyotakuAssessmentFieldKind;
  /** 自由記述を広く取る欄（複数行） */
  readonly multiline?: boolean;
  readonly unit?: string;
  readonly options?: readonly { readonly value: string; readonly label: string }[];
};

export type KyotakuAssessmentItem = {
  /** 項番（1〜23） */
  readonly no: number;
  readonly group: "basic" | "analysis";
  readonly name: string;
  /** 通知の「主な内容（例）」の要点（入力の手がかり） */
  readonly hint: string;
  readonly fields: readonly KyotakuAssessmentField[];
};

/** 項目の自由記述（状況・課題）。全項目に置く */
const NOTE: KyotakuAssessmentField = { key: "note", label: "状況", kind: "text", multiline: true };

/** アセスメントの理由（項番 9 の例・令和 5 年 10 月の通知） */
export const KYOTAKU_ASSESSMENT_REASONS = [
  { value: "initial", label: "初回" },
  { value: "renewal", label: "要介護認定の更新" },
  { value: "level_change", label: "区分変更" },
  { value: "service_change", label: "サービスの変更" },
  { value: "discharge", label: "退院・退所" },
  { value: "admission", label: "入所" },
  { value: "move", label: "転居" },
  { value: "life_change", label: "生活状況の変化" },
  { value: "office_change", label: "居宅介護支援事業所の変更" },
  { value: "periodic", label: "定期" },
  { value: "other", label: "その他" },
] as const;

const independence = (options: readonly { value: string; label: string }[]): KyotakuAssessmentField[] => [
  { key: "certified", label: "認定のときの判定", kind: "choice", options },
  { key: "current", label: "ケアマネから見た今の自立度", kind: "choice", options },
  NOTE,
];

/** 令和 5 年 10 月 16 日 老認発 1016 第 1 号で改正した版 */
const R5_10: readonly KyotakuAssessmentItem[] = [
  { no: 1, group: "basic", name: "基本情報（受付、利用者等基本情報）", hint: "受付（日時・対応者・方法）、家族等の基本情報、計画作成の状況（初回／初回以外）", fields: [NOTE] },
  { no: 2, group: "basic", name: "これまでの生活と現在の状況", hint: "現在の生活状況、これまでの生活歴", fields: [NOTE] },
  { no: 3, group: "basic", name: "利用者の社会保障制度の利用情報", hint: "被保険者情報（介護・医療保険）、年金の受給、生活保護、障害者手帳、その他の制度", fields: [NOTE] },
  { no: 4, group: "basic", name: "現在利用している支援や社会資源の状況", hint: "介護保険・医療保険・障害福祉・自治体の公的サービス・それ以外の生活支援", fields: [NOTE] },
  { no: 5, group: "basic", name: "日常生活自立度（障害）", hint: "障害高齢者の日常生活自立度。認定のときの判定と、ケアマネから見た今の自立度", fields: independence(independenceMobilityOptions) },
  { no: 6, group: "basic", name: "日常生活自立度（認知症）", hint: "認知症高齢者の日常生活自立度。認定のときの判定と、ケアマネから見た今の自立度", fields: independence(independenceDementiaOptions) },
  {
    no: 7,
    group: "basic",
    name: "主訴・意向",
    hint: "利用者の主訴や意向と、家族等の主訴や意向を分けて書く",
    fields: [
      { key: "client", label: "利用者の主訴・意向", kind: "text", multiline: true },
      { key: "family", label: "家族等の主訴・意向", kind: "text", multiline: true },
    ],
  },
  {
    no: 8,
    group: "basic",
    name: "認定情報",
    hint: "要介護状態区分、審査会の意見、区分支給限度額",
    fields: [{ key: "level", label: "要介護状態区分", kind: "choice", options: careLevelOptions }, NOTE],
  },
  { no: 9, group: "basic", name: "今回のアセスメントの理由", hint: "初回・認定の更新・区分変更・サービスの変更・退院退所など（理由は上の欄でも選ぶ）", fields: [NOTE] },
  {
    no: 10,
    group: "analysis",
    name: "健康状態",
    hint: "既往歴・主傷病・症状・痛み・褥そう、受診（かかりつけ医・歯科医・頻度）、服薬、健康への理解や意識",
    fields: [
      { key: "height", label: "身長", kind: "number", unit: "cm" },
      { key: "weight", label: "体重", kind: "number", unit: "kg" },
      { key: "bp", label: "血圧", kind: "text" },
      NOTE,
    ],
  },
  { no: 11, group: "analysis", name: "ADL", hint: "寝返り・起きあがり・座位・立位・立ち上がり・移乗・移動方法・歩行・階段・食事・整容・更衣・入浴・トイレ動作", fields: [NOTE] },
  { no: 12, group: "analysis", name: "IADL", hint: "調理・掃除・洗濯・買物・服薬管理・金銭管理・電話・交通機関の利用・車の運転", fields: [NOTE] },
  { no: 13, group: "analysis", name: "認知機能や判断能力", hint: "意思決定のための認知機能、判断能力、認知症の中核症状と行動・心理症状（頻度・状況・背景）", fields: [NOTE] },
  { no: 14, group: "analysis", name: "コミュニケーションにおける理解と表出の状況", hint: "理解の状況、表出の状況（視覚・聴覚、言語・非言語）、機器・方法", fields: [NOTE] },
  { no: 15, group: "analysis", name: "生活リズム", hint: "1 日・1 週間の過ごし方、活動の程度、休息・睡眠", fields: [NOTE] },
  { no: 16, group: "analysis", name: "排泄の状況", hint: "場所・方法、尿意・便意、失禁、後始末、排泄リズム、便秘・下痢", fields: [NOTE] },
  { no: 17, group: "analysis", name: "清潔の保持に関する状況", hint: "入浴・整容、皮膚や爪、寝具や衣類の状況", fields: [NOTE] },
  { no: 18, group: "analysis", name: "口腔内の状況", hint: "歯・義歯・かみ合わせ、口腔内の状態、口腔ケア", fields: [NOTE] },
  { no: 19, group: "analysis", name: "食事摂取の状況", hint: "食形態・回数・内容・量・栄養状態・水分量・準備する人、摂食嚥下機能、食事制限", fields: [NOTE] },
  { no: 20, group: "analysis", name: "社会との関わり", hint: "家族等・地域・仕事との関わり（役割・参加の意欲・活動）", fields: [NOTE] },
  { no: 21, group: "analysis", name: "家族等の状況", hint: "本人との関係・居住・年代・仕事・情報共有の方法、支援への参加（意思・負担感）、配慮すべきこと", fields: [NOTE] },
  { no: 22, group: "analysis", name: "居住環境", hint: "浴室・トイレ・食事の場所・動線、危険箇所・室温・機器、自宅周辺の環境と利便性", fields: [NOTE] },
  { no: 23, group: "analysis", name: "その他留意すべき事項・状況", hint: "虐待、経済的困窮、身寄りが無い、外国人、医療依存度が高い、看取り など", fields: [NOTE] },
];

/** 版 → 項目の定義。新しい版は末尾に足し、`KYOTAKU_ASSESSMENT_CURRENT_VERSION` を替える */
export const KYOTAKU_ASSESSMENT_FORMS: Readonly<Record<string, readonly KyotakuAssessmentItem[]>> = { "r5-10": R5_10 };
export const KYOTAKU_ASSESSMENT_CURRENT_VERSION = "r5-10";
export const KYOTAKU_ASSESSMENT_VERSIONS = Object.keys(KYOTAKU_ASSESSMENT_FORMS) as readonly string[];

export const KYOTAKU_ASSESSMENT_STATUSES = ["draft", "done"] as const;

/** 1 つの欄の値 */
const answerValue = z.union([z.string().max(4000), z.number().finite(), z.null()]);
/** 項目のまとまり（項番 → 欄のキー → 値） */
export const kyotakuAssessmentAnswersSchema = z.record(
  z.string().regex(/^\d{1,2}$/),
  z.record(z.string().regex(/^[a-z_]{1,40}$/), answerValue),
);
export type KyotakuAssessmentAnswers = z.infer<typeof kyotakuAssessmentAnswersSchema>;

/**
 * 答えが版の定義に合うか（項番がそのまとまりにある・欄のキーがその項目にある・選択肢の値が選択肢の中・数の欄は数）。
 * 合わなければ最初の食い違いの場所（`"5.current"` など）を返す。合えば null。純関数（画面と core が同じものを使う）
 */
export function kyotakuAnswersProblem(
  version: string,
  group: "basic" | "analysis",
  answers: KyotakuAssessmentAnswers,
): string | null {
  const items = KYOTAKU_ASSESSMENT_FORMS[version];
  if (!items) return "version";
  for (const [no, fields] of Object.entries(answers)) {
    const item = items.find((i) => String(i.no) === no && i.group === group);
    if (!item) return no;
    for (const [key, value] of Object.entries(fields)) {
      const field = item.fields.find((f) => f.key === key);
      if (!field) return `${no}.${key}`;
      if (value === null || value === "") continue;
      if (field.kind === "number" && typeof value !== "number") return `${no}.${key}`;
      if (field.kind !== "number" && typeof value !== "string") return `${no}.${key}`;
      if (field.kind === "choice" && !field.options?.some((o) => o.value === value)) return `${no}.${key}`;
    }
  }
  return null;
}

const date = z.string().date();

/** POST /assessment/clients/:client_id/kyotaku-assessments（下書きで入る） */
export const createKyotakuAssessmentApiSchema = z.object({
  facilityId: z.string().uuid().optional(),
  formVersion: z.string().max(20).optional(),
  assessedOn: date,
  reason: z.enum(KYOTAKU_ASSESSMENT_REASONS.map((r) => r.value) as [string, ...string[]]),
  assessorStaffId: z.string().uuid().optional(),
  certificationId: z.string().uuid().optional(),
  basic: kyotakuAssessmentAnswersSchema.optional(),
  analysis: kyotakuAssessmentAnswersSchema.optional(),
  summary: z.string().max(8000).optional(),
});

/** PATCH /assessment/kyotaku-assessments/:id（渡したキーだけ。完了の版は直せない） */
export const updateKyotakuAssessmentApiSchema = z.object({
  assessedOn: date.optional(),
  reason: z.enum(KYOTAKU_ASSESSMENT_REASONS.map((r) => r.value) as [string, ...string[]]).optional(),
  assessorStaffId: z.string().uuid().nullish(),
  certificationId: z.string().uuid().nullish(),
  status: z.enum(KYOTAKU_ASSESSMENT_STATUSES).optional(),
  basic: kyotakuAssessmentAnswersSchema.optional(),
  analysis: kyotakuAssessmentAnswersSchema.optional(),
  summary: z.string().max(8000).nullish(),
});

/** POST /assessment/kyotaku-assessments/:id/copy — 前の版を写した下書きを作る（実施日と理由は新しく入れる） */
export const copyKyotakuAssessmentApiSchema = z.object({
  assessedOn: date,
  reason: z.enum(KYOTAKU_ASSESSMENT_REASONS.map((r) => r.value) as [string, ...string[]]),
});

export type CreateKyotakuAssessmentApi = z.infer<typeof createKyotakuAssessmentApiSchema>;
export type UpdateKyotakuAssessmentApi = z.infer<typeof updateKyotakuAssessmentApiSchema>;
export type CopyKyotakuAssessmentApi = z.infer<typeof copyKyotakuAssessmentApiSchema>;
