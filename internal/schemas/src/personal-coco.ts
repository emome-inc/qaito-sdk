import { z } from "zod";
import { peerScreenReadSchema } from "./peer-screen-read";
import { PEER_BROWSER_TOOLS, PEER_CONT_MAX, PEER_HOPS_MAX, peerBrowserResultSchema, peerScreensInputSchema, type PeerBrowserCall, type PeerOpenProposal } from "./peer-screens";
export type { PeerOpenProposal } from "./peer-screens";

/**
 * 出どころ（「どこを読むか」の一覧。「何を勧めるか」の規則ではない）。
 * 読み方は各モジュールの `my-day.ts` の宣言（@qaito/modules/my-day が集める・並びは宣言の order）。ここは鍵の一覧だけ。
 */
export const MY_DAY_SOURCE_KEYS = [
  "calendar",
  "message",
  "directive",
  "announcement",
  "job-report",
  "audit",
  "kyotaku",
  "schedule",
  "nursing",
] as const;
export type MyDaySourceKey = (typeof MY_DAY_SOURCE_KEYS)[number];

/** 出どころを読めたか。missing = 権限が無い（no_access）か読めなかった（error）ので項目を出していない */
export type MyDaySourceState = { readonly state: "ok" } | { readonly state: "missing"; readonly reason: "no_access" | "error" };

/** 項目の種類（画面の並べ方・絵の手がかり。文はこの種類と値から画面が作る） */
export const MY_DAY_ITEM_KINDS = [
  /** 今日の予定（calendar） */
  "event",
  /** 招待の返事待ち（calendar・myResponse = needs_action） */
  "invite",
  /** Piazza の未読の件数（count） */
  "unread",
  /** Piazza の自分あての通知（メンション・返信・DM。count = 未読の数） */
  "mention",
  /** Piazza のリマインダー（開いている物） */
  "reminder",
  /** 業務連絡（確認待ち） */
  "directive",
  /** 新しいお知らせ（掲示から 3 日以内） */
  "announcement",
  /** マイジョブの今日の状態（未報告・出勤済み・退勤済み） */
  "job-report",
  /** 今日の作業のまとめ（count = 操作の件数） */
  "activity",
  /** 居宅の担当の期限・やること（count） */
  "kyotaku",
  /** 今日の訪問（schedule） */
  "visit",
  /** 訪問看護のオンコールの未読（count） */
  "oncall",
] as const;
export type MyDayItemKind = (typeof MY_DAY_ITEM_KINDS)[number];

/**
 * 今日の仕事の 1 項目（事実だけ）。`id` は `{source}:{kind}:{元の ID か鍵}` で、まとめ（MyDaySummary）はこの ID だけを指す。
 * 利用者の氏名は入れない（出どころの口が返す範囲の題・件数だけ）。
 */
export type MyDayItem = {
  readonly id: string;
  readonly source: MyDaySourceKey;
  readonly kind: MyDayItemKind;
  /** 題（予定の題・業務連絡の題・お知らせの題）。件数だけの項目は null */
  readonly title: string | null;
  /** 細かい種類（居宅の件数の鍵 `plan_expiring` など・マイジョブの状態 `none` / `started` / `ended`・通知の種類） */
  readonly detail: string | null;
  /** 時刻のある物の開始（ISO 8601・UTC）。終日・時刻の無い物は null */
  readonly at: string | null;
  /** 期限の日（YYYY-MM-DD・JST）。無ければ null */
  readonly due: string | null;
  /** 件数の項目の数。件数でない項目は null */
  readonly count: number | null;
  /** 開く先（同じ web の中のパス・または組み込みアプリの URL）。無ければ null */
  readonly href: string | null;
  readonly from?: string | null;
};

/** getMyDay の返り（GET /place-member/my-day） */
export type MyDay = {
  /** 業務日（YYYY-MM-DD・JST） */
  readonly date: string;
  /** 束を作った時刻（ISO 8601） */
  readonly generatedAt: string;
  readonly items: readonly MyDayItem[];
  /** 出どころごとの読めたか（読めない物は項目を出さず、ここで missing） */
  readonly sources: Readonly<Record<MyDaySourceKey, MyDaySourceState>>;
};

/** 1 行の文と、その文が指す項目の ID（束に無い ID は捨てる・文だけの行は出さない） */
export type MyDaySummaryLine = {
  readonly text: string;
  readonly itemIds: readonly string[];
};

/** summarizeMyDay の返り（POST /place-member/my-day/summary） */
export type MyDaySummary = {
  readonly date: string;
  /** 挨拶を含む頭の 1 文（項目を指さない・束に無い事は書かない） */
  readonly greeting: string;
  /** 今日の仕事の行（上から順にやると良い順） */
  readonly lines: readonly MyDaySummaryLine[];
  /** 先にやると良い項目の ID（lines の中の ID だけ） */
  readonly first: readonly string[];
  /** まとめの材料にした束（画面はこれで項目を描く） */
  readonly day: MyDay;
};

/** POST /place-member/my-day/summary の入力（今は空でよい。言い直し・短くの合図だけ） */
export const summarizeMyDayInputSchema = z
  .object({
    /** short = 3 行まで */
    length: z.enum(["normal", "short"]).optional(),
  })
  .strict();
export type SummarizeMyDayInput = z.infer<typeof summarizeMyDayInputSchema>;

export const COCO_NOTE_KINDS = ["carryover"] as const;
export type CocoNoteKind = (typeof COCO_NOTE_KINDS)[number];

/** CoCo との会話の 1 行（shared.coco_conversation・本人の行だけ）。道具の呼び・読んだ結果・承認待ちの中身は持たない */
export type CocoConversationLine = {
  readonly id: string;
  /** person = 本人の文・coco = CoCo の文 */
  readonly role: "person" | "coco";
  readonly text: string;
  /** 書いた時刻（ISO 8601・UTC） */
  readonly at: string;
  /** /ask の 1 回の頼みの印（同じ頼みの本人の文と CoCo の返事が同じ値）。無ければ null */
  readonly runId: string | null;
};

/** 会話を残す日数（これより古い行は見回りの掃除が消す） */
export const COCO_CONVERSATION_KEEP_DAYS = 90;

/** GET /place-member/conversation の絞り（新しい順・before より前・ページング） */
export const listCocoConversationQuerySchema = z
  .object({
    /** この時刻より前の行だけ（ISO 8601・前のページの一番古い行の at） */
    before: z.iso.datetime({ offset: true }).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(30),
  })
  .strict();
export type ListCocoConversationQuery = z.infer<typeof listCocoConversationQuerySchema>;

/** 依頼の文の上限 */
export const COCO_ASK_TEXT_MAX = 2000;

/** 1 つの輪の記録に載せる手の上限（ログの 1 行を大きくしない・輪のブラウザの呼びは 40 まで = 足りる。ブラウザはこれで切る） */
export const PEER_TIMING_STEPS_MAX = 60;
export const PEER_TIMING_ROUNDS_MAX = 40;
/** 1 つの時間の上限（10 分。越えた物は送らない） */
const timingMs = z.number().int().min(0).max(600_000);
/** 1 手の結末: done・ref が古い・見つからない・本人が断った・画面に譲った・止めた・前の手が done 以外で実行しなかった（D）・同じ呼びが再び届いた（C） */
export const PEER_STEP_OUTCOMES = ["done", "stale", "missing", "refused", "yielded", "stopped", "skipped", "dup"] as const;
export const peerTimingStepSchema = z
  .object({
    /** 道具の呼びの ID（返りの browser.calls[].id） */
    id: z.string().min(1).max(100),
    tool: z.enum(PEER_BROWSER_TOOLS),
    /** 輪の何回目の api の呼びで届いた手か（0 始まり） */
    round: z.number().int().min(0).max(PEER_TIMING_ROUNDS_MAX),
    outcome: z.enum(PEER_STEP_OUTCOMES),
    /** 画面の写しを作った → api に送った */
    observe: timingMs.optional(),
    /** 送った → 最初の 1 バイト（流しが無い間は 送った → 返りが全部届いた） */
    transport: timingMs.optional(),
    /** 最初の 1 バイト → この手の呼びが閉じた（流しのときだけ） */
    inference: timingMs.optional(),
    /** この手の呼びの最初の 1 字 → 呼びが閉じた（書く時間・流しのときだけ。inference に含まれる） */
    line: timingMs.optional(),
    /** 呼びが閉じた → 操作を通した（asked を引いた残り） */
    dispatch: timingMs.optional(),
    /** 危ない物を本人に聞いていた時間 */
    asked: timingMs.optional(),
    /** 操作を通した → 画面が落ち着いた */
    settle: timingMs.optional(),
    /** 落ち着いた → 次の api の呼びに結果が載った */
    feedback: timingMs.optional(),
  })
  .strict();
export type PeerTimingStep = z.infer<typeof peerTimingStepSchema>;
export const peerLoopTimingSchema = z
  .object({
    /** api を呼んだ回数（この輪の） */
    rounds: z.number().int().min(0).max(PEER_TIMING_ROUNDS_MAX + 1),
    /** 頼みを送った → 輪が終わった */
    totalMs: z.number().int().min(0).max(3_600_000),
    steps: z.array(peerTimingStepSchema).max(PEER_TIMING_STEPS_MAX),
  })
  .strict();
export type PeerLoopTiming = z.infer<typeof peerLoopTimingSchema>;

export const PEER_INSTANT_KINDS = ["save", "press", "open", "scroll", "again"] as const;
export const PEER_INSTANT_OUTCOMES = ["done", "none", "unsure", "declined", "stopped"] as const;
export const peerInstantRecordSchema = z
  .object({
    kind: z.enum(PEER_INSTANT_KINDS),
    outcome: z.enum(PEER_INSTANT_OUTCOMES),
    /** 言った → 終わった */
    ms: timingMs,
    /** 写しを読んだ時間 */
    read: timingMs.optional(),
    /** 操作を通した時間 */
    act: timingMs.optional(),
    /** 画面が落ち着くまで */
    settle: timingMs.optional(),
  })
  .strict();
export type PeerInstantRecord = z.infer<typeof peerInstantRecordSchema>;

/** 頼みの POST に添える記録の上限（輪の時間と E の記録を合わせて） */
export const PEER_TELEMETRY_MAX = 20;
/**
 * 頼みの POST に添える記録（任意）。サーバーはログに出すだけで、モデル・cont・会話の行には入れない。ID・道具の名前・数字だけ
 */
export const peerTelemetrySchema = z
  .object({
    /** 終わった輪の時間（どの輪かは runId） */
    timing: z.array(peerLoopTimingSchema.extend({ runId: z.string().uuid() }).strict()).max(PEER_TELEMETRY_MAX).optional(),
    instants: z.array(peerInstantRecordSchema).max(PEER_TELEMETRY_MAX).optional(),
  })
  .strict()
  .refine((v) => (v.timing?.length ?? 0) + (v.instants?.length ?? 0) <= PEER_TELEMETRY_MAX, { message: "telemetry max" });
export type PeerTelemetry = z.infer<typeof peerTelemetrySchema>;

export const PEER_THEN_DROP_REASONS = ["failed", "alert", "dialog", "no_success", "claim", "value", "stopped", "no_ops"] as const;
/** ブラウザが見た事実から型で作った一言の上限（「〔○○〕に移りました。」など） */
export const PEER_THEN_TEXT_MAX = 300;
export const peerThenOutcomeSchema = z
  .object({
    shown: z.boolean(),
    why: z.enum(PEER_THEN_DROP_REASONS).optional(),
    /** 出したときの一言（ブラウザが見た事実から型で作った物・モデルの文ではない）。会話の行にはこれを残す。改行なし */
    text: z.string().trim().min(1).max(PEER_THEN_TEXT_MAX).regex(/^[^\r\n]+$/u).optional(),
  })
  .strict()
  .refine((v) => (v.shown ? v.text !== undefined && v.why === undefined : v.text === undefined), { message: "shown needs text" });
export type PeerThenOutcome = z.infer<typeof peerThenOutcomeSchema>;

/** POST /place-member/ask の入力。runId を渡すと同じ依頼の続き（前の答え・承認の結果を踏まえる） */
export const cocoAskInputSchema = z
  .object({
    /** 頼みの文。移った先で続ける（resume）ときは無い */
    text: z.string().trim().min(1).max(COCO_ASK_TEXT_MAX).optional(),
    /** open_screen で移った先で、同じ頼み（runId）の輪を続ける。hop = 何回目の移りか */
    resume: z
      .object({
        hop: z.number().int().min(1).max(PEER_HOPS_MAX),
        /** 移る前にこの頼みで成功した画面の操作の数（台帳の画面の鍵ごと・名前や値は入れない）。open の返りの acts をそのまま持ち越す */
        acts: z.record(z.string().max(80).regex(/^[a-z?][a-z0-9.?-]*$/), z.number().int().min(0).max(1000)).optional(),
      })
      .strict()
      .optional(),
    runId: z.string().uuid().optional(),
    /** 画面の手がかり（今いるアプリのパス・選んでいる利用者の ID など）。権限には使わない */
    screen: z
      .object({
        path: z.string().max(300).optional(),
        clientId: z.string().uuid().optional(),
        /** この画面に Peer が入れられるフォーム（data-peer-form）が在るか。在るときだけ「画面で入れる」へ渡せる（権限には使わない） */
        forms: z.boolean().optional(),
        /** 今選んでいる事業所（all = 全事業所）と名前。組織名。範囲の確かめの文に使う（判断の材料・権限には使わない） */
        facility: z.object({ id: z.union([z.string().uuid(), z.literal("all")]), name: z.string().trim().min(1).max(80) }).strict().optional(),
        orgName: z.string().trim().min(1).max(80).optional(),
        /** 本人が入れる事業所（選べる事業所の全部・名前）。範囲があいまいか（2 つ以上）をモデルが判断する材料 */
        facilities: z.array(z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(80) }).strict()).max(200).optional(),
        /** 本人の役割（職種・役割の名前・5 つまで） */
        roles: z.array(z.string().trim().min(1).max(40)).max(5).optional(),
        /** 今の画面の写し（read_screen と同じ物・@qaito/schemas/peer-screen-read・頼みの最初に添える）。本人が見ている物なので渡してよいが、api はログ・会話の行に残さない */
        snapshot: peerScreenReadSchema.optional(),
      })
      .strict()
      .optional(),
    /**
     * Peer の画面の台帳（web がナビの定義から組む全部の画面・本人に依らない固定の順）と今いる画面の鍵（@qaito/schemas/peer-screens）。
     * 在るときだけ open_screen を渡す。本人が入れる鍵は api が台帳の app・scope から決め直す（権限には使わない）
     */
    screens: peerScreensInputSchema.optional(),
    /** ブラウザの道具の結果を返して輪を続ける: 前の返りの browser.cont（そのまま）と、呼びごとの結果 */
    cont: z.string().min(2).max(PEER_CONT_MAX).optional(),
    /** 呼びごとの結果。込み合いで止まったあとの〔続ける〕（返りの retry.cont）は空の配列で送る */
    results: z.array(peerBrowserResultSchema).max(20).optional(),
    /**
     * 前の返りの browser.then（終わりの 1 文）をブラウザが出したか（cont + results と一緒に）。shown なら、サーバーはモデルを呼ばずに
     * その文を会話の行に残して終える（結果は数える）。捨てたなら今までどおり続ける
     */
    then: peerThenOutcomeSchema.optional(),
    /** 前の輪の時間・モデルを呼ばない命令の記録（任意・ログに出すだけ） */
    telemetry: peerTelemetrySchema.optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    const modes = [v.text !== undefined, v.resume !== undefined, v.cont !== undefined || v.results !== undefined].filter(Boolean).length;
    if (modes !== 1) ctx.addIssue({ code: "custom", message: "one of text / resume / cont" });
    if ((v.resume || v.cont !== undefined) && v.runId === undefined) ctx.addIssue({ code: "custom", message: "runId required" });
    if ((v.cont === undefined) !== (v.results === undefined)) ctx.addIssue({ code: "custom", message: "cont and results together" });
    if (v.then !== undefined && v.cont === undefined && v.resume === undefined) ctx.addIssue({ code: "custom", message: "then with cont or resume" });
  });
export type CocoAskInput = z.infer<typeof cocoAskInputSchema>;

/** 承認待ちの中身の 1 行（本人が読める形）。label = 道具の入力の説明・value = ID は利用者・事業所・職員の名前に引き直した物（引けなければ ID のまま） */
export type CocoPendingDisplayRow = { readonly label: string; readonly value: string };

/** 承認待ちの 1 件（書く道具の呼び・中身を見せてから本人が押す） */
export type CocoPendingAction = {
  /** 承認の鍵（decide に送り返す） */
  readonly id: string;
  /** 道具の名前（`@qaito/tools`） */
  readonly tool: string;
  /** 道具の表示名（`status_label`） */
  readonly label: string;
  /** 呼びの引数（そのまま・display が無いときだけ画面が出す） */
  readonly input: Readonly<Record<string, unknown>>;
  /** 本人に見せる中身（引数を 1 つずつ・省かない） */
  readonly display: readonly CocoPendingDisplayRow[];
};

/** 読んだ道具の 1 件（何を見たかを本人が見られる） */
export type CocoToolUse = {
  readonly tool: string;
  readonly label: string;
  readonly ok: boolean;
  /** 本人の所への作る・直すで、承認を待たずにその場で行った書き込み（画面が「その場で行いました」と出す）。読む道具・承認後の実行は無い */
  readonly auto?: boolean;
};

/** POST /place-member/ask・/ask/:runId/decide の返り */
export type CocoAskResult = {
  readonly runId: string;
  /** CoCo の答え（空なら承認待ちだけ） */
  readonly text: string;
  readonly used: readonly CocoToolUse[];
  /** 本人の承認を待つ書き込み（無ければ空） */
  readonly pending: readonly CocoPendingAction[];
  /** 上限（時間・道具の回数）に当たって途中で止めたか */
  readonly partial: boolean;
  /**
   * 画面のフォームに入れる頼みだったとき（hand_to_screen）。画面はこの text で POST /place-member/screen-runs を呼んで操作モードを始める。
   * 渡したときは承認待ちを作らない。画面にフォームが無いとき（screen.forms が無い）は渡さない
   */
  readonly screen?: { readonly text: string } | null;
  /**
   * 画面で応える頼みだったとき（open_screen・鍵と引数は api が台帳と表示権・scope で確かめ済み）。画面は confirm（Peer が書いた
   * 確かめの 1 問）に〔開く〕〔やめる〕を付けて出し、〔開く〕で web の台帳の道へ移る。承認待ちは作らない・保存はしない
   */
  readonly open?: PeerOpenProposal | null;
  /** 「ここ」を指す画面の写しの ref（finish が指した物・在れば画面はそこを一度囲んで見える所へ送る） */
  readonly point?: string | null;
  /** 指す ref の全部（point はその最初・5 つまで）。画面は順に囲む */
  readonly points?: readonly string[] | null;  /**
   * ブラウザの道具を呼んで止まったとき（read_screen・click・type など）。画面は calls を順に実行し、結果を cont と一緒に
   * POST /place-member/ask（runId・cont・results）で返す。cont はメモリだけに持つ（ストレージに置かない）
   */
  readonly browser?: {
    readonly calls: readonly PeerBrowserCall[];
    readonly cont: string;
    readonly then?: boolean | null;
  } | null;
  /**
   * ask_user で本人に聞いて止まったとき。本人の答えを results（id・content = 答えの文）と cont で POST /place-member/ask に返すと、
   * 同じ頼みの続きになる（cont はメモリだけ）。無ければ（古い返り）答えは新しい頼みとして送る
   */
  readonly question?: { readonly id: string; readonly cont: string } | null;
  /**
   * AI の込み合いで続けられずに止まったとき（やり直しても通らなかった）。画面は〔続ける〕を出し、押されたら
   * { runId, cont: retry.cont, results: [] } で送ると、止まった所から続く（cont はメモリだけ）
   */
  readonly retry?: { readonly cont: string } | null;
  /** 段取りの控えの今の 1 行（長い頼みのときだけ・画面が「今これをやっています」に出す）。無ければ null */
  readonly doing?: string | null;
  /** 画面の手を、本人の別の頼みが使っている。画面は browser・open を実行せず、claim（hand）で空くのを待ってから実行する */
  readonly handBusy?: boolean;
  readonly timing?: CocoAskLegTiming | null;
  readonly cut?: "guardrail" | "upstream" | null;
};

export const COCO_ASK_STREAM_ACCEPT = "text/event-stream";
/** 1 つの返り（モデルの 1 回の応答）で流す call の上限 */
export const COCO_ASK_STREAM_CALLS_MAX = 6;
export type CocoAskStreamEvent =
  | ({ readonly type: "call"; readonly seq: number; readonly runId: string } & PeerBrowserCall)
  | { readonly type: "say"; readonly seq: number; readonly runId: string; readonly text: string }
  | { readonly type: "note"; readonly runId: string; readonly text: string }
  | ({ readonly type: "end" } & CocoAskResult)
  /** 流し始めたあとで断った・落ちた（流さない形の 4xx・5xx の代わり）。code は REST の失敗の名前（INVALID_INPUT・UNAVAILABLE など） */
  | { readonly type: "error"; readonly code: string };

/** 1 回のモデルの呼び。ms はどれも脚の始まりから */
export type CocoAskModelTiming = {
  /** 送った */
  readonly sentAt: number;
  /** 最初の 1 バイトが返った（流しのときだけ・流さない呼びは null） */
  readonly firstByteAt: number | null;
  /** 呼びが閉じた */
  readonly closedAt: number;
  /** 出力のトークン */
  readonly out: number;
  /** 返った道具の呼びの数（ブラウザの道具の数） */
  readonly calls: number;
  readonly browser: number;
  /** 流したときだけ: 道具の呼びの塊ごとの、最初の 1 字（startAt）と閉じた時（closedAt）。line = closedAt − startAt */
  readonly blocks?: readonly { readonly id: string; readonly startAt: number; readonly closedAt: number }[];
};

/** 脚（1 回の POST /place-member/ask）の時間 */
export type CocoAskLegTiming = {
  /** 受けた → 返した（返す直前） */
  readonly legMs: number;
  /** モデルを呼んだ回数（込み合いのやり直しは数えない） */
  readonly modelCalls: number;
  readonly model: readonly CocoAskModelTiming[];
};

/** 承認待ちの 1 つの依頼（run）。期限は run の中でいちばん早く切れる物 */
export type CocoAskPendingRun = {
  readonly runId: string;
  /** この run の承認待ちのどれかが切れる時刻（ISO 8601）。切れた物は決められない */
  readonly expiresAt: string;
  readonly pending: readonly CocoPendingAction[];
};

/**
 * GET /place-member/ask/pending の返り（本人の、期限内でまだ決めていない承認待ち・新しい依頼から・上限つき）。
 * 画面を読み直したあと、承認待ちを戻すための読み（決めるのは /ask/:runId/decide）
 */
export type CocoAskPendingResult = {
  readonly runs: readonly CocoAskPendingRun[];
};

/** 1 つの操作モードの段の数の上限（表の CHECK と同じ） */
export const COCO_SCREEN_STEPS_MAX = 8;
/** 最後に動いてから止まるまで（分）・始まりから止まるまで（分） */
export const COCO_SCREEN_IDLE_MIN = 30;
export const COCO_SCREEN_DEADLINE_MIN = 120;
/** 1 つの操作モードの AI の呼びと入力トークンの上限（どれかに当たったら止める） */
export const COCO_SCREEN_CALLS_MAX = 30;
export const COCO_SCREEN_TOKENS_MAX = 400_000;

const screenKey = z.string().regex(/^[a-z][a-z0-9._-]{0,99}$/);

/**
 * 段 = 1 つのフォーム。鍵だけ（欄の値・名前・見出しの文は持たない。見出しは画面が行き先の表から引く）。
 * ids は道の穴（利用者・職員の ID）だけ
 */
export const cocoScreenStepSchema = z
  .object({
    formKey: screenKey,
    appKey: z.string().regex(/^[a-z][a-z0-9-]{0,39}$/),
    routeKey: screenKey,
    ids: z.object({ client: z.string().uuid().optional(), staff: z.string().uuid().optional(), facility: z.string().uuid().optional() }).strict().optional(),
  })
  .strict();
export type CocoScreenStep = z.infer<typeof cocoScreenStepSchema>;

export const cocoScreenPlanSchema = z.array(cocoScreenStepSchema).min(1).max(COCO_SCREEN_STEPS_MAX);

export type CocoScreenRunStatus = "working" | "waiting_save" | "done" | "stopped" | "expired";
export type CocoScreenStopReason = "person" | "expired" | "deadline" | "limit" | "signout" | "replaced" | "failed";

/** 今の操作モード（GET /place-member/screen-runs/current・読むだけ）。動いている物が無ければ run は null・期限が過ぎてまだ閉じていない物があれば ended（閉じるまで出る） */
export type CocoScreenRun = {
  readonly id: string;
  readonly runId: string;
  readonly status: CocoScreenRunStatus;
  readonly plan: readonly CocoScreenStep[];
  readonly stepIndex: number;
  /** 保存待ちのときだけ（保存の合図に載せる） */
  readonly stepToken: string | null;
  readonly expiresAt: string;
};
export type CocoScreenCurrentResult = {
  readonly run: CocoScreenRun | null;
  readonly ended: { readonly id: string; readonly reason: CocoScreenStopReason } | null;
};

/** 保存の合図（POST /place-member/screen-runs/current/saved）。今の段の鍵とフォームが合い、保存待ちのときだけ進む */
export const cocoScreenSavedInputSchema = z.object({ stepToken: z.string().uuid(), formKey: screenKey }).strict();
export type CocoScreenSavedInput = z.infer<typeof cocoScreenSavedInputSchema>;
export type CocoScreenSavedResult = { readonly run: CocoScreenRun | null; readonly finished: boolean };

/** 行ける所の数・1 か所のフォームの数・欄の数の上限（画面の申告なので形で縛る） */
export const COCO_SCREEN_TARGETS_MAX = 30;
export const COCO_SCREEN_FORMS_PER_TARGET_MAX = 20;
export const COCO_SCREEN_FIELDS_MAX = 80;
/** 欄の値・頼みの文の上限 */
export const COCO_SCREEN_VALUE_MAX = 400;
export const COCO_SCREEN_TEXT_MAX = 1000;

const screenTitle = z.string().trim().min(1).max(40);
const screenIds = z.object({ client: z.string().uuid().optional(), staff: z.string().uuid().optional(), facility: z.string().uuid().optional() }).strict();

/** 行ける所（画面が行き先の表から組む・表示権の外はサーバーが resolveAppAccess で落とし直す） */
export const cocoScreenTargetSchema = z
  .object({
    routeKey: screenKey,
    appKey: z.string().regex(/^[a-z][a-z0-9-]{0,39}$/),
    title: screenTitle,
    forms: z
      .array(z.object({ formKey: screenKey, title: screenTitle, open: z.string().regex(/^[a-z][a-z0-9._:-]{0,99}$/).optional() }).strict())
      .min(1)
      .max(COCO_SCREEN_FORMS_PER_TARGET_MAX),
  })
  .strict();
export type CocoScreenTarget = z.infer<typeof cocoScreenTargetSchema>;

/** 始める（POST /place-member/screen-runs・AI を呼ぶ）。動いている run が在れば replace のときだけ取り替える */
export const cocoScreenStartInputSchema = z
  .object({
    text: z.string().trim().min(1).max(COCO_SCREEN_TEXT_MAX),
    runId: z.string().uuid().optional(),
    route: screenKey.nullable().optional(),
    ids: screenIds.optional(),
    targets: z.array(cocoScreenTargetSchema).min(1).max(COCO_SCREEN_TARGETS_MAX),
    replace: z.boolean().optional(),
  })
  .strict();
export type CocoScreenStartInput = z.infer<typeof cocoScreenStartInputSchema>;

/** 段の見せ方（plan の段に、画面が使う見出しと「開く」の鍵を添えた物。サーバーは targets から引き直すだけ） */
export type CocoScreenPlanStep = CocoScreenStep & { readonly title: string; readonly open?: string };
export type CocoScreenStartResult = { readonly run: CocoScreenRun | null; readonly steps: readonly CocoScreenPlanStep[]; readonly say: string };

/** 画面が読んだ欄（skip の欄は送らない）。値は 400 字まで */
export const cocoScreenFieldSchema = z
  .object({
    key: z.string().min(1).max(120),
    label: z.string().max(120),
    kind: z.enum(["text", "textarea", "number", "date", "select", "check", "choice"]),
    value: z.string().max(COCO_SCREEN_VALUE_MAX),
    required: z.boolean(),
    editable: z.boolean(),
    options: z.array(z.object({ value: z.string().max(200), label: z.string().max(200) }).strict()).max(200).optional(),
    max: z.number().int().positive().max(100_000).optional(),
  })
  .strict();
export type CocoScreenField = z.infer<typeof cocoScreenFieldSchema>;

/** 今の段の値を決める（POST /place-member/screen-runs/current/fill・AI を呼ぶ）。今の段の formKey と合うときだけ */
export const cocoScreenFillInputSchema = z
  .object({
    formKey: screenKey,
    fields: z.array(cocoScreenFieldSchema).min(1).max(COCO_SCREEN_FIELDS_MAX),
    ids: screenIds.optional(),
  })
  .strict();
export type CocoScreenFillInput = z.infer<typeof cocoScreenFillInputSchema>;
export type CocoScreenFillSkip = { readonly key: string; readonly reason: "unknown" | "readonly" | "option" | "token" | "length" };
export type CocoScreenFillResult = {
  readonly values: Readonly<Record<string, string>>;
  readonly skipped: readonly CocoScreenFillSkip[];
  /** 保存待ちの合図の鍵（値が 1 つも無ければ null・保存待ちにしない） */
  readonly stepToken: string | null;
  readonly say: string;
  /**
   * 入れる値が 1 つも決まらなかったので、サーバーがこの段を飛ばして次の段へ進めたか（保存を待たない）。画面は saved を送らずに次の段の fill へ。
   * Guardrail・上限・1 日の上限・つながらないときは進めない（false）
   */
  readonly advanced: boolean;
  /** 飛ばした段が最後だったので操作モードが終わったか */
  readonly finished: boolean;
};

/** 止める（POST /place-member/screen-runs/current/stop）。人の「やめる」とサインアウトだけ（ほかの理由はサーバーが決める） */
export const cocoScreenStopInputSchema = z.object({ reason: z.enum(["person", "signout"]).default("person") }).strict();
export type CocoScreenStopInput = z.infer<typeof cocoScreenStopInputSchema>;

/** POST /place-member/ask/:runId/decide の入力（承認するもの・やめるもの） */
export const cocoAskDecideInputSchema = z
  .object({
    approve: z.array(z.string().min(1).max(100)).max(20).default([]),
    reject: z.array(z.string().min(1).max(100)).max(20).default([]),
  })
  .strict();
export type CocoAskDecideInput = z.infer<typeof cocoAskDecideInputSchema>;

export type CocoHint = {
  readonly id: string;
  readonly text: string;
  readonly actionLabel: string;
  readonly askText: string | null;
};

/** きっかけ（画面が送る）。stalled = 手が止まった・saved = 保存した・moved = 紙を移った */
export const COCO_HINT_TRIGGERS = ["stalled", "saved", "moved"] as const;
export type CocoHintTrigger = (typeof COCO_HINT_TRIGGERS)[number];

/** POST /place-member/hint の入力。screen は今の画面の中身（名前・本文の長い物を入れない・画面が作る要約） */
export const getCocoHintInputSchema = z
  .object({
    path: z.string().trim().min(1).max(300),
    clientId: z.string().uuid().optional(),
    trigger: z.enum(COCO_HINT_TRIGGERS).optional(),
    screen: z.record(z.string(), z.unknown()),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (JSON.stringify(v.screen).length > 12_000) ctx.addIssue({ code: "custom", message: "size" });
  });
export type GetCocoHintInput = z.infer<typeof getCocoHintInputSchema>;

export type GetCocoHintResult = { readonly hint: CocoHint | null };

/** 手助けへの返事。accept = お願い・dismiss = 要らない（同じ中身は出さない）・quiet = この画面では静かに */
export const COCO_HINT_RESPONSES = ["accept", "dismiss", "quiet"] as const;
export type CocoHintResponse = (typeof COCO_HINT_RESPONSES)[number];

export const respondCocoHintInputSchema = z
  .object({
    hintId: z.string().min(1).max(120),
    response: z.enum(COCO_HINT_RESPONSES),
  })
  .strict();
export type RespondCocoHintInput = z.infer<typeof respondCocoHintInputSchema>;

/** 返事の結果。accept で askText があれば、画面はそれを /ask に渡す */
export type RespondCocoHintResult = { readonly askText: string | null };

/** 頼みの 1 本の期限（始まりから） */
export const COCO_RUN_DEADLINE_HOURS = 24;
export const COCO_RUNS_MAX = 5;
export const COCO_RUN_ACTIVE_MAX_MS = 60 * 60_000;
/** 画面が離れてから、次に開いた画面が聞かずに引き受けてよい間（秒）。過ぎたら〔続ける〕を押してもらう */
export const COCO_RUN_SILENT_SEC = 60;
/** 離れた合図が無いまま（落ちた・別のタブ）待っている頼みを、ほかの画面が〔続ける〕で拾えるまで（秒） */
export const COCO_RUN_OFFER_SEC = 20;
/** サーバーが持つ続きの代わりに、画面へ渡す印（中身は渡さない）。画面はこの印を見て /runs/:id/advance へ返す */
export const COCO_RUN_CONT = "run";

export type CocoRunStatus = "running" | "waiting" | "done" | "stopped" | "failed" | "expired";
export type CocoRunWaitKind = "hand" | "answer" | "retry";

/** 画面が見る頼みの 1 本（中身は持たない） */
export type CocoRunView = {
  readonly runId: string;
  readonly status: CocoRunStatus;
  readonly waitKind: CocoRunWaitKind | null;
  /** 最後に動いてからの秒 */
  readonly idleSec: number;
  /** 引き受けている画面（ページを開くごとの印・無ければ null） */
  readonly handTab: string | null;
  /** 画面が離れてからの秒（離れていなければ null） */
  readonly releasedSec: number | null;
  /** 一覧に出す短い題（本人の頼みの文の先頭） */
  readonly title: string;
  /** 今の 1 行（段取りの控え・待っているときだけ） */
  readonly doing: string | null;
  /** 後ろに在る頼み（裏で始めた・後ろへ回した）。画面を開く・操作する前に、本人に聞く */
  readonly aside?: boolean;
};
/** 頼みの 1 本と、画面が続けるのに要る返り（待っているとき・終わったとき。進めている間は null）。続きの中身は印に替えてある */
export type CocoRunState = {
  readonly run: CocoRunView;
  readonly result: CocoAskResult | null;
  /** この頼みが今、画面の手を持っているか（手は本人で 1 本だけ。持っていない間は、返りの操作を実行しない） */
  readonly hand: boolean;
  /** GET だけ・画面の手を待つ頼みだけ: 今 claim（hand: true）すれば手を取れそうか（ほかの頼みが持っていない）。待つ画面は、これが true になってから claim する */
  readonly handFree?: boolean;
  /** 前の画面が、離れる前に終えた操作（呼びの ID）。次の画面は、これを「効いたか分からない」にしない */
  readonly done?: readonly string[];
};

/** GET /place-member/coco/state — どのアプリで開いても同じ Peer に見せるための今（読むだけ・AI は呼ばない） */
export type CocoState = {
  readonly introSeen: boolean;
  /** 今日（JST）の挨拶を、どこかの画面でもう出したか */
  readonly greetedToday: boolean;
  /** 頼みをサーバーが持つ道が使えるか（false なら画面が輪を持つ今までの道） */
  readonly serverRuns: boolean;
  /** AI の予算（本人の 1 日か、組織の日・週・月）を使い切っていて、済んでいない頼みも承認待ちも無い。画面は Peer を出さない */
  readonly resting: boolean;
  /** 本人の動いている頼みか、終わったがまだ受け取っていない頼み（無ければ null） */
  readonly run: CocoRunView | null;
  /** 動いている頼みと、終わったがまだ受け取っていない頼みの全部（動いている物が先・新しい順） */
  readonly runs: readonly CocoRunView[];
};

/** 挨拶に添える、前に途中で終わった頼み（onDate = 頼んだ日・request = 本人が頼んだ言葉） */
export type CocoGreetingResume = { readonly onDate: string; readonly request: string };
/** POST /place-member/coco/greeting/claim。resume = 前に途中で終わった頼みも聞く（この画面が挨拶に出せるときだけ true。出さない画面が言った事にしない） */
export const cocoGreetingClaimInputSchema = z.object({ resume: z.boolean().optional() });
export type CocoGreetingClaimInput = z.infer<typeof cocoGreetingClaimInputSchema>;
/** POST /place-member/coco/greeting/claim の返り */
export type CocoGreetingClaim = { readonly first: boolean; readonly resume: CocoGreetingResume | null };

const cocoRunTab = z.string().uuid();
const cocoRunScreen = { screen: cocoAskInputSchema.shape.screen, screens: cocoAskInputSchema.shape.screens, telemetry: cocoAskInputSchema.shape.telemetry };

/** POST /place-member/runs — 頼みを始める（ほかの頼みは止めない。COCO_RUNS_MAX 本を超えるなら断る） */
/** runId = 画面が先に決めた頼みの ID（返りが来る前に移っても「離れた」「止めて」を言えるように・省けばサーバーが作る）。
 *  background = 今の頼みと並べて裏で走らせる。受け付けたらすぐ、中身の無い返り（runId だけ）を返す。答え・画面の操作は claim で受け取る */
export const cocoRunStartInputSchema = z.object({ tab: cocoRunTab, runId: z.string().uuid().optional(), background: z.boolean().optional(), text: z.string().trim().min(1).max(COCO_ASK_TEXT_MAX), ...cocoRunScreen }).strict();
export type CocoRunStartInput = z.infer<typeof cocoRunStartInputSchema>;

/** POST /place-member/runs/:id/advance — 画面の手の結果・本人の答え（results）・続ける（results が空）で次へ進める */
export const cocoRunAdvanceInputSchema = z
  .object({ tab: cocoRunTab, results: z.array(peerBrowserResultSchema).max(20), then: peerThenOutcomeSchema.optional(), ...cocoRunScreen })
  .strict();
export type CocoRunAdvanceInput = z.infer<typeof cocoRunAdvanceInputSchema>;

/** POST /place-member/runs/:id/claim — この画面が引き受ける。take = 本人が〔続ける〕を押した・Peer 自身が移った（離れた合図を待たない）。
 *  hand: true = 画面の手も取る・延ばす（操作を実行する前と、実行している間 10 秒ごと。返りの hand が false なら、ほかの頼みが使っている） /
 *  false = 引き受けたまま手を空けて後ろへ回す（done = まだ返していない、終えた操作の ID） / 省く = 手には触らない。
 *  hand の付いた物は、もう引き受けている画面からだけ効き、終わっていても返りを受け取った事にしない */
export const cocoRunClaimInputSchema = z.object({ tab: cocoRunTab, take: z.boolean().default(false), hand: z.boolean().optional(), done: z.array(peerBrowserResultSchema.shape.id).max(20).optional() }).strict();
/** POST /place-member/runs/:id/release — この画面が離れる（頼みは止めない）。done = まだ返していない、終えた操作の ID（中身は送らない） */
export const cocoRunReleaseInputSchema = z.object({ tab: cocoRunTab, done: z.array(peerBrowserResultSchema.shape.id).max(20).optional() }).strict();

/** ある利用者・職員についての Peer の覚えを消す（システムのメンバーだけの内部の口）。operatorId = 求めを実行した人。includeOpaque = だれが出てくるか分からない置き場（メモなど）も組織の全員の分を消す */
export const eraseCocoMemoryInputSchema = z.object({ subjectKind: z.enum(["client", "staff"]), subjectId: z.string().uuid(), operatorId: z.string().uuid(), includeOpaque: z.boolean().optional() });
