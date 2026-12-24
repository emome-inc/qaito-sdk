import { z } from "zod";

/**
 * 勧めの状態。shown = 出した / seen = 見た / accepted = お願い / later = 保留（次の朝にまた出す）/
 * dismissed = 見送る（指す先と中身が同じ間は出さない）/ expired = 期限切れ（その日のうちに返事が無かった）
 */
export const COCO_SUGGESTION_STATUSES = ["shown", "seen", "accepted", "later", "dismissed", "expired"] as const;
export type CocoSuggestionStatus = (typeof COCO_SUGGESTION_STATUSES)[number];

/** 本人の返事（seen は開いた印） */
/**
 * 返事の種類。seen = 出たのを見た（画面が自動で送る・open に残る）/ accept = お願い（提案）/ ack = 分かった（連絡・報告を片付ける・
 * 状態は accepted で open から外れる・頼む文は返さない）/ later = 保留 / dismiss = 見送る
 */
export const COCO_SUGGESTION_RESPONSES = ["seen", "accept", "ack", "later", "dismiss"] as const;
export type CocoSuggestionResponse = (typeof COCO_SUGGESTION_RESPONSES)[number];

/** 本文・なぜの上限（DB の CHECK と同じ値） */
export const COCO_SUGGESTION_BODY_MAX = 400;
export const COCO_SUGGESTION_REASON_MAX = 400;
/** 1 人 1 日に出す勧めの上限 */
export const COCO_SUGGESTIONS_PER_DAY = 5;

export type CocoSuggestionAction = {
  /** 画面に出す短い言い方（「下書きを作る」など） */
  readonly label: string;
  readonly askText: string;
  /** 使うと見込んだ道具（`@qaito/tools` の名前・手がかりだけ。実行には使わない） */
  readonly tool: string | null;
};

export const COCO_SUGGESTION_CATEGORIES = ["proposal", "notice", "report"] as const;
export type CocoSuggestionCategory = (typeof COCO_SUGGESTION_CATEGORIES)[number];

/** 種類を導く（1 か所）。預かった仕事を指す物は報告・やる事（askText）が在れば提案・ほかは連絡（提案のつもりでも action が無ければ連絡に落ちる） */
export function cocoSuggestionCategory(s: { readonly targetRef: string | null; readonly action: { readonly askText?: string | null } | null }): CocoSuggestionCategory {
  if (s.targetRef?.startsWith("task:")) return "report";
  if (s.action && s.targetRef?.startsWith("memory:resume:")) return "proposal";
  if (s.action && typeof s.action.askText === "string" && s.action.askText.trim() !== "") return "proposal";
  return "notice";
}

/** 勧めの 1 件（本人の行だけ） */
export type CocoSuggestion = {
  readonly id: string;
  /** 出した業務日（YYYY-MM-DD・JST） */
  readonly workDate: string;
  readonly body: string;
  /** なぜ出したか（事実の束の項目に基づく一言） */
  readonly reason: string;
  readonly action: CocoSuggestionAction | null;
  /** 種類（提案・連絡・報告）。列は持たず読むときに導く（`cocoSuggestionCategory`） */
  readonly category: CocoSuggestionCategory;
  readonly targetRef: string | null;
  /** 開く先（指す先の項目の href を写した物）。無ければ null */
  readonly href: string | null;
  readonly status: CocoSuggestionStatus;
  /** 保留のときに、また出す業務日 */
  readonly laterUntil: string | null;
  readonly createdAt: string;
  readonly respondedAt: string | null;
};

/** GET /place-member/suggestions の絞り。open = 今出ている物（出した・見た・保留の期日が来た物）/ all = 履歴も */
export const listCocoSuggestionsQuerySchema = z
  .object({
    view: z.enum(["open", "all"]).default("open"),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
export type ListCocoSuggestionsQuery = z.infer<typeof listCocoSuggestionsQuerySchema>;

/** POST /place-member/suggestions/:id/respond の入力 */
export const respondCocoSuggestionInputSchema = z
  .object({
    response: z.enum(COCO_SUGGESTION_RESPONSES),
  })
  .strict();
export type RespondCocoSuggestionInput = z.infer<typeof respondCocoSuggestionInputSchema>;

export type RespondCocoSuggestionResult = {
  readonly suggestion: CocoSuggestion;
  /** accept のときだけ。askCoco に渡す文（action が無ければ null = 開く先を見るだけ） */
  readonly askText: string | null;
};

/** 見回りのきっかけ。open = ポータル・画面を開いたとき / morning = 朝のジョブ */
export const COCO_PATROL_TRIGGERS = ["open", "morning"] as const;
export type CocoPatrolTrigger = (typeof COCO_PATROL_TRIGGERS)[number];

/**
 * 見回りの終わり方。ran = 判定まで回した / skipped_recent = 前の見回りから間が無い / skipped_budget = 本人の今日の CoCo のトークンが 1 日の上限（組織の dailyTokensPerUser）か、見回りの枠（COCO_PATROL_DAILY_TOKENS）に達した /
 * skipped_daily_cap = 本人の 1 日の勧めの上限に達した / no_change = 前の見回りから変わった物が無い / llm_refused = AI を呼べなかった
 */
export const COCO_PATROL_DAILY_TOKENS = 300_000;
/** 見回りの枠に入る機能の名前（前方一致・輪・下ごしらえ・文） */
export const COCO_PATROL_BUDGET_FEATURE_PREFIXES = ["coco_patrol"] as const;
export const COCO_BUDGET_FEATURE_PREFIXES = ["coco_"] as const;

export const COCO_PATROL_OUTCOMES = ["ran", "skipped_recent", "skipped_budget", "skipped_daily_cap", "no_change", "llm_refused"] as const;
export type CocoPatrolOutcome = (typeof COCO_PATROL_OUTCOMES)[number];

export const runCocoPatrolInputSchema = z
  .object({
    beat: z
      .object({
        /** その日に画面を開いた時刻（ISO）。材料だけ */
        openedAt: z.string().datetime({ offset: true }).optional(),
      })
      .strict()
      .optional(),
    screen: z
      .object({
        path: z.string().max(300).optional(),
        clientId: z.string().uuid().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type RunCocoPatrolInput = z.infer<typeof runCocoPatrolInputSchema>;

/** 見回りの結果（出した数だけ。中身は suggestions で読む） */
export type CocoPatrolResult = {
  readonly outcome: CocoPatrolOutcome;
  /** 判定に回した項目の数 */
  readonly considered: number;
  /** 出した勧めの数 */
  readonly created: number;
  /** 次に心拍を送ってよい時刻（ISO）。モデルが返した次に見る時刻を 10 分〜3 時間に丸めた物。画面はこれに従う（無ければ送らない） */
  readonly nextBeatAt?: string | null;
  /**
   * そのとき AI が使えるか（開いた見回り・心拍の返り）。この見回りが AI を呼べなかったら false・呼べたら true・呼ばなかったら
   * 今日いちばん近い「AI を呼んだ見回り」の結果（無ければ true）。画面は false のとき声かけを出さない
   */
  readonly aiAvailable?: boolean;
};

/** 手引きの置き場。standard = 運営の標準（全組織）/ organization = 組織の全体 / facility = 事業所の書き足し */
export const COCO_GUIDE_SCOPES = ["standard", "organization", "facility"] as const;
export type CocoGuideScope = (typeof COCO_GUIDE_SCOPES)[number];

export const COCO_GUIDE_TITLE_MAX = 80;
export const COCO_GUIDE_BODY_MAX = 8000;

/** 手引きの見出し（見回りは見出しだけを常に持ち、要るときに本文を読む） */
export type CocoGuideHeading = {
  readonly id: string;
  readonly scope: CocoGuideScope;
  readonly facilityId: string | null;
  readonly title: string;
  readonly updatedAt: string;
};

export type CocoGuide = CocoGuideHeading & { readonly body: string };

/**
 * PUT /place-member/guides — 組織・事業所の手引きを書く（id 無しで作る・id で直す）。
 * facilityId = null は組織の全体（全事業所を見られる管理者だけ）。事業所の手引きは、その事業所を範囲に持つ facility:write の人
 */
export const saveCocoGuideInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    facilityId: z.string().uuid().nullable(),
    title: z.string().trim().min(1).max(COCO_GUIDE_TITLE_MAX),
    body: z.string().trim().min(1).max(COCO_GUIDE_BODY_MAX),
  })
  .strict();
export type SaveCocoGuideInput = z.infer<typeof saveCocoGuideInputSchema>;

export type CocoActivityEntry =
  | { readonly id: string; readonly at: string; readonly kind: "read"; readonly trigger: CocoPatrolTrigger; readonly outcome: CocoPatrolOutcome; readonly sources: readonly string[]; readonly considered: number; readonly created: number }
  | { readonly id: string; readonly at: string; readonly kind: "suggested"; readonly suggestion: CocoSuggestion }
  | { readonly id: string; readonly at: string; readonly kind: "responded"; readonly suggestion: CocoSuggestion };

export const listCocoActivityQuerySchema = z
  .object({
    days: z.coerce.number().int().min(1).max(30).default(7),
    limit: z.coerce.number().int().min(1).max(200).default(50),
  })
  .strict();
export type ListCocoActivityQuery = z.infer<typeof listCocoActivityQuerySchema>;

/**
 * 預かった仕事の状態。entrusted = 預かった / working = 進めている / waiting = 人を待っている（本人の押しが要る所で止めた）/
 * done = 済んだ / stopped = やめた
 */
export const COCO_TASK_STATUSES = ["entrusted", "working", "waiting", "done", "stopped"] as const;
export type CocoTaskStatus = (typeof COCO_TASK_STATUSES)[number];

export const COCO_TASK_TEXT_MAX = 1000;
export const COCO_TASK_NOTE_MAX = 1000;

/** 預かった仕事の 1 件（本人の行だけ） */
export type CocoTask = {
  readonly id: string;
  /** 本人が預けた文 */
  readonly text: string;
  readonly targetRef: string | null;
  readonly href: string | null;
  /** 期限（YYYY-MM-DD・JST）。無ければ null */
  readonly due: string | null;
  readonly status: CocoTaskStatus;
  /** 最後の見回りで CoCo が残した進み具合の一言（無ければ null） */
  readonly lastNote: string | null;
  readonly askText: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
};

/** GET /place-member/tasks の絞り。open = 済んだ・やめた以外 */
export const listCocoTasksQuerySchema = z
  .object({
    view: z.enum(["open", "all"]).default("open"),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();
export type ListCocoTasksQuery = z.infer<typeof listCocoTasksQuerySchema>;

/** POST /place-member/tasks — 預ける */
export const entrustCocoTaskInputSchema = z
  .object({
    text: z.string().trim().min(1).max(COCO_TASK_TEXT_MAX),
    targetRef: z.string().max(200).optional(),
    due: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .strict();
export type EntrustCocoTaskInput = z.infer<typeof entrustCocoTaskInputSchema>;

/** POST /place-member/tasks/:id/close — 済みにする / やめる */
export const closeCocoTaskInputSchema = z
  .object({
    close: z.enum(["done", "stopped"]),
  })
  .strict();
export type CloseCocoTaskInput = z.infer<typeof closeCocoTaskInputSchema>;

/**
 * POST /place-member/tasks/:id/answer — CoCo が聞き返した仕事（人を待っている・askText なし）に本人が答える。
 * 答えは仕事の進み具合（lastNote）に「聞いた事 / 本人の答え」で足し、状態を「進めている」に戻して、その仕事だけを 1 回調べ直す
 */
/** 聞き返しへの答えの上限（進み具合 1000 字に「聞いた事（300 字まで）/ 本人の答え」で足すので、答えを丸ごと残せる長さ） */
export const COCO_TASK_ANSWER_MAX = 600;

export const answerCocoTaskInputSchema = z
  .object({
    answer: z.string().trim().min(1).max(COCO_TASK_ANSWER_MAX),
  })
  .strict();
export type AnswerCocoTaskInput = z.infer<typeof answerCocoTaskInputSchema>;

/** CoCo が自分のために書く「気にかけている事」1 件。輪のたびにモデルが書き直す（足す・閉じる・次に見る時刻）。本人が見られて消せる */
export type CocoWatchItem = {
  /** 事柄（「14:00 の会議の資料」など） */
  readonly topic: string;
  /** 指す先（今日の仕事の項目の id）。無ければ null */
  readonly ref: string | null;
  /** 次に見る時刻（ISO） */
  readonly nextAt: string;
  /** ひとこと（「昨日も 9:40 に出していたので急がない」など） */
  readonly note: string;
};
/** 一覧の件数の上限（本文 2000 字の内に収める） */
export const COCO_WATCH_MAX = 8;

