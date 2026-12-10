import { z } from "zod";

/** 場所の鍵（アプリ）。入口のアプリからサーバーが決める（権限には使わない・上限は持ち主の scope） */
export const PLACE_KEYS = ["piazza"] as const;
export type PlaceKey = (typeof PLACE_KEYS)[number];
export const placeKeySchema = z.enum(PLACE_KEYS);

/** できる事の名前（`{場所や持ち主}.{何を}`・例 `piazza.composer.setDraft`・`message.post`）。英小文字・数字・. - _ */
export const placeCapabilityNameSchema = z.string().regex(/^[a-z][a-z0-9-]*(\.[a-zA-Z][a-zA-Z0-9-]*)+$/).max(80);

/** 断った理由の種類（画面・LLM に渡す。文は vocabulary が種類から作る） */
export const PLACE_REFUSAL_REASONS = [
  /** 権限が足りない・出す条件を満たさない（どの権限かは needs の表示名で別に渡す） */
  "forbidden",
  /** 指示の期限が切れた */
  "expired",
  /** 同じ指示はもう実行した（結果は返す） */
  "duplicate",
  /** 宛先・期待値が変わった（人が先に直した・アーカイブされた・欄が消えた） */
  "stale",
  /** 入力・指示の形が違う・指示が今の認証（組織・頼んだ人・場所）と合わない */
  "invalid",
  /** 画面の受け口が断った（人がその欄を触っている・欄に収まらない 等。理由は受け口の文） */
  "refused",
] as const;
export type PlaceRefusalReason = (typeof PLACE_REFUSAL_REASONS)[number];

/** quota_day / quota_month = AI の利用の上限（組織の日・月の予算）に達した。「もう一度」を促さない */
export const PLACE_REFUSAL_DETAILS = ["not_here", "not_participant", "member_absent", "archived", "temporary", "quota_day", "quota_month"] as const;
export type PlaceRefusalDetail = (typeof PLACE_REFUSAL_DETAILS)[number];

/**
 * (ア) 画面を操作する。**client の受け口**（`@qaito/sdk/place` の `usePlaceReceiver`）が実行する。
 * 入れるだけ = 人の入力と同じ。保存・送るのは人（`persist: "human"`・Piazza の下書き）。
 */
export type PlaceScreenCapability<Input = unknown> = {
  readonly kind: "screen";
  readonly name: string;
  /** LLM に見せる説明（何をする受け口か・1 文） */
  readonly description: string;
  /** 入力の形（client の受け口と server の道具の宣言の両方が使う） */
  readonly input: z.ZodType<Input>;
  /** 戻せるか（受け口が `undo` を持つ） */
  readonly undoable: boolean;
  readonly persist: "human";
};

export type PlaceReceiverResult =
  | { readonly ok: true; readonly data?: Readonly<Record<string, unknown>> }
  | {
      readonly ok: false;
      readonly reason: "refused";
      readonly message?: string;
      readonly nothing?: true;
    };

/** 受け口の data の上限（JSON の字数）。超えたら client が断り（invalid）にする */
export const PLACE_SCREEN_DATA_MAX_CHARS = 20_000;

export type PlaceCommitCapability<Target = unknown> = {
  readonly kind: "commit";
  readonly name: string;
  readonly description: string;
  /** 要る scope（`{module}:{read|write}`）。その場の行 ∩ 頼んだ人 がすべて持つときだけ出す・実行する */
  readonly needs: readonly string[];
  /** 宛先の形（投稿先のチャンネル・スレッドなど。指示に入る） */
  readonly target: z.ZodType<Target>;
  /** 実行する口（呼ばれるモジュールのゲートの口・port 越し・place-member の access.calls に宣言） */
  readonly entry: { readonly module: string; readonly entry: string };
  /** 二重の実行の鍵: 指示の ID（DB の行）を口の `requestId`（行の source_id）に入れる。いまは 1 種類だけ */
  readonly dedupe: "instruction-id";
};

export type PlaceCapability = PlaceScreenCapability | PlaceCommitCapability;

/**
 * 場所の宣言（業務モジュールの `place.ts`・データだけ）。基盤 place-member が step・decide の LLM に見せる。
 * 読む道具（server が人の名義の下で読む）は基盤 place-member の places/ に置く（モジュールの口を呼ぶので）
 */
export type PlaceDefinition = {
  /** CoCo の人柄と、この場所での決まり（system に入る・名前は印のまま・事実に無い事は言わない） */
  readonly system: string;
  readonly capabilities: readonly PlaceCapability[];
  /** 声かけ（decide）の決まり。無い場所は声かけをしない */
  readonly decideSystem?: string;
  /** 空き欄の並行生成（fill）の決まり。無い場所は fill を断る */
  readonly fillSystem?: string;
};

/** 線の上（/me・step の道具の宣言）に載る「できる事」の説明（Zod は JSON Schema にして渡す） */
export const placeCapabilityViewSchema = z.object({
  kind: z.enum(["screen", "commit"]),
  name: placeCapabilityNameSchema,
  description: z.string().max(300),
  undoable: z.boolean().optional(),
  persist: z.enum(["human"]).optional(),
});
export type PlaceCapabilityView = z.infer<typeof placeCapabilityViewSchema>;

/** 画面で今開いている受け口（同じ名前が複数あるとき key で分ける・例 Piazza の本流とスレッドの入力欄 = channelId:parentId） */
export const placeReceiverRefSchema = z.object({
  name: placeCapabilityNameSchema,
  key: z.string().max(120).optional(),
});
export type PlaceReceiverRef = z.infer<typeof placeReceiverRefSchema>;

export const placeScreenSchema = z.object({
  placeKey: placeKeySchema,
  /** 今のパス（クエリを除く・例 /c/{channelId}） */
  route: z.string().max(300),
  /** 開いている物の ID（例 { channelId, threadParentId }・{ clientId, sheet }） */
  context: z.record(z.string().max(60), z.string().max(120)).refine((v) => Object.keys(v).length <= 12, "context"),
  /** 今登録されている受け口（server が道具を絞るのに使う・登録の無い受け口は呼ばない） */
  receivers: z.array(placeReceiverRefSchema).max(40),
});
export type PlaceScreen = z.infer<typeof placeScreenSchema>;

const TEXT_MAX = 4_000;
const RESULT_MAX = 8_000;

/** 1 頼みの手数の上限（assistant の応答の数） */
export const PLACE_STEP_MAX_TURNS = 12;
/** 履歴の合計の文字数の上限 */
export const PLACE_STEP_MAX_TOTAL_CHARS = 120_000;

/** 画面の道具の呼び（step が返す・client の受け口が実行する） */
export const placeScreenCallSchema = z.object({
  /** 呼びの ID（結果を返すときの鍵） */
  id: z.string().min(1).max(80),
  name: placeCapabilityNameSchema,
  key: z.string().max(120).optional(),
  input: z.record(z.string(), z.unknown()),
});
export type PlaceScreenCall = z.infer<typeof placeScreenCallSchema>;

/** 画面の道具の結果（client が次の step に載せる） */
export const placeScreenResultSchema = z.object({
  id: z.string().min(1).max(80),
  result: z.discriminatedUnion("ok", [
    z.object({
      ok: z.literal(true),
      data: z
        .record(z.string().max(120), z.unknown())
        .refine((d) => JSON.stringify(d).length <= PLACE_SCREEN_DATA_MAX_CHARS)
        .optional(),
    }),
    z.object({ ok: z.literal(false), reason: z.enum(PLACE_REFUSAL_REASONS), message: z.string().max(300).optional() }),
  ]),
});
export type PlaceScreenResult = z.infer<typeof placeScreenResultSchema>;

/** 履歴の 1 つ（人の頼み・CoCo の手・画面の道具の結果）。読む道具の結果は server の中で済ませ、履歴に要約だけ残す */
export const placeTurnSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("user"), text: z.string().min(1).max(TEXT_MAX) }),
  z.object({
    role: z.literal("assistant"),
    /** server が返した 1 手をそのまま戻す（server が履歴を持たない・client が持つ） */
    step: z.lazy(() => placeStepOutputSchema),
  }),
  z.object({ role: z.literal("screen"), results: z.array(placeScreenResultSchema).min(1).max(12) }),
]);
export type PlaceTurn = z.infer<typeof placeTurnSchema>;

export const placeStepInputSchema = z
  .object({
    screen: placeScreenSchema,
    turns: z.array(placeTurnSchema).min(1).max(PLACE_STEP_MAX_TURNS * 3 + 1),
  })
  .superRefine((v, ctx) => {
    if (v.turns[0]?.role !== "user") ctx.addIssue({ code: "custom", message: "first" });
    if (v.turns.filter((t) => t.role === "assistant").length >= PLACE_STEP_MAX_TURNS) ctx.addIssue({ code: "custom", message: "turns" });
    if (JSON.stringify(v.turns).length > PLACE_STEP_MAX_TOTAL_CHARS) ctx.addIssue({ code: "custom", message: "size" });
  });
export type PlaceStepInput = z.infer<typeof placeStepInputSchema>;

/** 個人の CoCo へ渡す頼みの文の上限（@qaito/schemas/personal-coco の COCO_ASK_TEXT_MAX と同じ） */
export const PLACE_HANDOFF_TEXT_MAX = 2000;

export const placeStepOutputSchema: z.ZodType<PlaceStepOutput> = z.lazy(() =>
  z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("say"), text: z.string().max(TEXT_MAX), final: z.boolean() }),
    z.object({ kind: z.literal("screen"), say: z.string().max(TEXT_MAX).optional(), calls: z.array(placeScreenCallSchema).min(1).max(12) }),
    z.object({ kind: z.literal("confirm"), say: z.string().max(TEXT_MAX).optional(), instruction: placeInstructionViewSchema }),
    z.object({ kind: z.literal("done"), text: z.string().max(TEXT_MAX).optional() }),
    z.object({ kind: z.literal("handoff"), text: z.string().min(1).max(PLACE_HANDOFF_TEXT_MAX) }),
    z.object({
      kind: z.literal("refused"),
      reason: z.enum(PLACE_REFUSAL_REASONS),
      missing: z.array(z.string().max(60)).max(20).optional(),
      detail: z.enum(PLACE_REFUSAL_DETAILS).optional(),
    }),
  ]),
);
export type PlaceStepOutput =
  | { kind: "say"; text: string; final: boolean }
  | { kind: "screen"; say?: string; calls: PlaceScreenCall[] }
  | { kind: "confirm"; say?: string; instruction: PlaceInstructionView }
  | { kind: "done"; text?: string }
  /** この画面の外の頼み（ほかのアプリの記録・予定・連絡・今日の仕事）。画面が個人の CoCo の頼まれた作業（/place-member/ask）に渡す */
  | { kind: "handoff"; text: string }
  | { kind: "refused"; reason: PlaceRefusalReason; missing?: string[]; detail?: PlaceRefusalDetail };

/** 声かけの入力: 画面の文脈 + 事実（名前は印・本文なし）+ できる事ごとの「今できるか」 */
export const placeDecideInputSchema = z
  .object({
    screen: placeScreenSchema,
    facts: z.record(z.string(), z.unknown()),
    can: z
      .array(z.object({ name: placeCapabilityNameSchema, label: z.string().max(120), available: z.boolean(), why: z.string().max(200) }))
      .max(40),
  })
  .superRefine((v, ctx) => {
    if (JSON.stringify(v).length > 12_000) ctx.addIssue({ code: "custom", message: "size" });
  });
export type PlaceDecideInput = z.infer<typeof placeDecideInputSchema>;

export const placeDecisionSchema = z.object({
  speak: z.boolean(),
  capability: placeCapabilityNameSchema.nullable(),
  text: z.string().max(300),
  /** ボタンの種類（文は vocabulary） */
  buttons: z.array(z.enum(["accept", "later", "decline"])).max(3),
});
export type PlaceDecision = z.infer<typeof placeDecisionSchema>;

/** 指示の種類: execute = (イ) の実行（投稿など） */
export const PLACE_INSTRUCTION_KINDS = ["execute"] as const;
export type PlaceInstructionKind = (typeof PLACE_INSTRUCTION_KINDS)[number];

/** 指示の寿命（秒・5 分以内）。期限を過ぎた行は消す仕事が掃く */
export const PLACE_INSTRUCTION_TTL_SEC = 5 * 60;

/**
 * 指示の中身（**DB の行**・基盤 place-member の表。表の形・置き場・GRANT・門番・掃除は dev-C と決める）。
 * 画面とやり取りするのは ID だけ。実行のときに、今の認証（組織・頼んだ人）と一致するか・出す条件・**1 回だけ**を確かめて閉じる。
 * 頼んだ人・組織・場所・CoCo はサーバーが認証と入口から入れる（入力にしない）。ID は二重の実行の鍵（口の requestId = 行の source_id）
 */
export type PlaceInstruction = {
  readonly id: string;
  readonly kind: PlaceInstructionKind;
  readonly organizationId: string;
  /** 頼んだ人（userId） */
  readonly requestedBy: string;
  /** 場所（サーバーが入口から決めた物） */
  readonly placeKey: PlaceKey;
  /** CoCo（システムメンバーの ID） */
  readonly memberId: string;
  readonly capability: string;
  /** 宛先（投稿先 { channelId, parentId } 等） */
  readonly target: Readonly<Record<string, string | null>>;
  /** 見せた文そのもの（実行する口に渡す本文） */
  readonly text?: string;
  readonly expiresAt: string;
  /** 使った時刻（1 回だけ・null = まだ） */
  readonly usedAt: string | null;
};

/** 画面に渡す形（見せる文・宛先・期限・ID）。画面は ID だけを送り返す */
export const placeInstructionViewSchema = z.object({
  instructionId: z.string().uuid(),
  kind: z.enum(PLACE_INSTRUCTION_KINDS),
  capability: placeCapabilityNameSchema,
  /** 見せる文 */
  text: z.string().max(TEXT_MAX).optional(),
  target: z.record(z.string().max(60), z.string().max(120).nullable()),
  expiresAt: z.string().datetime(),
});
export type PlaceInstructionView = z.infer<typeof placeInstructionViewSchema>;

/** POST /place-member/execute（(イ)・人の「お願いします」）。入力は指示の ID だけ */
export const placeExecuteInputSchema = z.object({ instructionId: z.string().uuid() });
export type PlaceExecuteInput = z.infer<typeof placeExecuteInputSchema>;

export type PlaceExecuteResult =
  | { ok: true; instructionId: string; created: boolean; result: Readonly<Record<string, string | null>> }
  | { ok: false; instructionId: string; reason: Exclude<PlaceRefusalReason, "duplicate">; missing?: string[]; detail?: PlaceRefusalDetail };

/** GET /place-member/me（場所は入口からサーバーが決める・引数は取らない） */
export type PlaceMemberMe =
  | {
      show: true;
      placeKey: PlaceKey;
      /** CoCo（システムメンバー）の表示名・顔の鍵（見た目はアプリ） */
      member: { id: string; name: string };
      /** 配る「できる事」（この人・この場所で使える物の鍵と説明） */
      capabilities: PlaceCapabilityView[];
    }
  | {
      show: false;
      /** 入口に場所が無い（not_builtin_app）ときは null */
      placeKey: PlaceKey | null;
      /** 出さない理由の種類（missing_scopes = その場の行の scope を全部は持たない・no_place = 行が無い・unavailable = CoCo が止まっている / 読めない） */
      reason: "missing_scopes" | "no_place" | "not_builtin_app" | "unavailable";
    };

/** bf-ui の AssistantState と同じ語（SDK は bf-ui を入れないので写しを持つ・契約テストで一致を見る） */
export const PLACE_VIEW_STATES = ["idle", "hasNews", "listening", "thinking", "working", "done", "trouble"] as const;
export type PlaceViewStateName = (typeof PLACE_VIEW_STATES)[number];

/**
 * `@qaito/sdk/place` の hook（usePlaceMember）が返す見た目の材料。アプリはこれを bf-ui の Assistant に渡して描く。
 * 文言は持たない（text は server が返した文・ボタンは種類）。
 */
export type PlaceMemberViewState = {
  state: PlaceViewStateName;
  /** 吹き出しの文（無ければ吹き出しを出さない） */
  text: string | null;
  /** 確かめの指示（confirm のとき） */
  pending: PlaceInstructionView | null;
  buttons: readonly ("accept" | "later" | "decline")[];
  /** 輪が走っているか（止めるボタンの出し分け） */
  running: boolean;
};

/** 監査の metadata.actor（dev-C の主体の変種〔頼まれた名義〕と合わせる・値は載せない） */
export type PlaceMemberActor = {
  kind: "system_member";
  member_id: string;
  place_key: PlaceKey | "system";
  requested_by: { kind: "user"; user_id: string } | { kind: "system"; job: string };
  origin: string;
  module: string;
};
