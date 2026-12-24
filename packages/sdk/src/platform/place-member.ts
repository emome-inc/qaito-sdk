
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

/**
 * 場所の CoCo — この人・この入口で CoCo を出すか・配る「できる事」。casing = camelCase。
 */
export function createPlaceMemberNamespace(tx: SdkTransport) {
  return {
    /** この人・この入口で CoCo を出すか・配る「できる事」 GET /place-member/me */
    me: () => tx.request<import("@qaito/schemas/place-member").PlaceMemberMe>("GET", `/place-member/me`),
    /** 個人の CoCo の今日の仕事の事実の束（持ち主の名義だけ・読めない出どころは欠ける） GET /place-member/my-day */
    myDay: () => tx.request<import("@qaito/schemas/personal-coco").MyDay>("GET", `/place-member/my-day`),
    /** 今日のまとめ（束 + 覚え → AI・行は束の項目の ID だけを指す） POST /place-member/my-day/summary */
    summarizeMyDay: (input?: import("@qaito/schemas/personal-coco").SummarizeMyDayInput) =>
      tx.request<import("@qaito/schemas/personal-coco").MyDaySummary>("POST", `/place-member/my-day/summary`, input),
    /** 本人と CoCo の会話（新しい順・before でページング・本人の文と CoCo の文だけ） GET /place-member/conversation */
    listConversation: (params?: Partial<import("@qaito/schemas/personal-coco").ListCocoConversationQuery>) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoConversationLine[]>("GET", `/place-member/conversation${buildQueryString(params)}`),
    /** 頼まれた作業（読むのはその場・書く道具は承認待ちで返す） POST /place-member/ask */
    ask: (input: import("@qaito/schemas/personal-coco").CocoAskInput) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoAskResult>("POST", `/place-member/ask`, input),
    /** 頼まれた作業を流して受ける（SSE・合図は call / say / end / error = CocoAskStreamEvent。ブラウザの呼びが閉じるたびに call が届く） POST /place-member/ask */
    askStream: (input: import("@qaito/schemas/personal-coco").CocoAskInput): Promise<ReadableStream> =>
      tx.requestStream("POST", `/place-member/ask`, input),
    /** 本人の、期限内でまだ決めていない承認待ち（画面を読み直したあとに戻す・決めるのは decideAsk） GET /place-member/ask/pending */
    listAskPending: () =>
      tx.request<import("@qaito/schemas/personal-coco").CocoAskPendingResult>("GET", `/place-member/ask/pending`),
    /** 本人が Peer の自己紹介を見たか（人ごと・端末をまたぐ・読むだけ） GET /place-member/coco/intro */
    getIntro: () =>
      tx.request<{ seen: boolean; seen_at: string | null; visible: boolean }>("GET", `/place-member/coco/intro`),
    /** Peer の使った量（人 × 日のトークン・機能の内訳・1 人 1 日の上限に届いたか・組織の管理者） GET /place-member/personal-agent/usage */
    getPersonalAgentUsage: (query: import("@qaito/schemas/personal-agent-usage").PersonalAgentUsageQuery) =>
      tx.request<import("@qaito/schemas/personal-agent-usage").PersonalAgentUsage>("GET", `/place-member/personal-agent/usage${buildQueryString(query)}`),
    /** Peer の画面の台帳のうち、本人が入れる画面の宣言（今の画面の鍵・移る先の URL を組む） GET /place-member/screens */
    listScreens: () =>
      tx.request<import("@qaito/schemas/peer-screens").PeerScreensList>("GET", `/place-member/screens`),
    /** Peer の自己紹介を見たにする（何度呼んでも同じ） POST /place-member/coco/intro/seen */
    markIntroSeen: () => tx.request<{ seen: true; seen_at: string }>("POST", `/place-member/coco/intro/seen`),
    /** どのアプリで開いても同じ Peer に見せるための今（自己紹介を見たか・今日の挨拶を出したか・頼みをサーバーが持つ道が使えるか・動いている頼み）。読むだけ・AI を呼ばない GET /place-member/coco/state */
    getState: () =>
      tx.request<import("@qaito/schemas/personal-coco").CocoState>("GET", `/place-member/coco/state`),
    /** 今日（JST）の挨拶をこの画面が出してよいか。1 日 1 回だけ first = true（どのアプリ・タブで開いても）。input.resume = true なら、前に途中で終わった頼みも返す（挨拶に出せる画面だけ） POST /place-member/coco/greeting/claim */
    claimGreeting: (input?: import("@qaito/schemas/personal-coco").CocoGreetingClaimInput) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoGreetingClaim>("POST", `/place-member/coco/greeting/claim`, input),
    /** 頼みを始める（AI を呼ぶ）。続きはサーバーが持ち、画面へは印だけを返す。画面が消えても、画面の手か本人を待つ所まで走る。ほかの頼みは止めない（同時に 5 本まで・超えたら 422）。background なら受け付けたらすぐ返して裏で走らせる（答えは claimRun で受け取る）。Accept: text/event-stream なら ask と同じ合図で流す POST /place-member/runs */
    startRun: (input: import("@qaito/schemas/personal-coco").CocoRunStartInput) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoAskResult>("POST", `/place-member/runs`, input),
    /** 頼みの今（本人の行だけ・読むだけ・AI を呼ばない）。待っているとき・終わったときは画面へ渡す返りも。画面の手を待つ頼みなら handFree = 本人のほかの頼みが手を使っていないか（空くのを待つ画面は、これを見て、空いたら claimRun を 1 回送る） GET /place-member/runs/:id */
    getRun: (id: string) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoRunState>("GET", `/place-member/runs/${pathParam(id, "id")}`),
    /** 画面の手の結果・本人の答え・続ける（results が空）で次へ進める（AI を呼ぶ）。引き受けている画面からだけ（ほかは 409）。Accept: text/event-stream なら流す POST /place-member/runs/:id/advance */
    advanceRun: (id: string, input: import("@qaito/schemas/personal-coco").CocoRunAdvanceInput) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoAskResult>("POST", `/place-member/runs/${pathParam(id, "id")}/advance`, input),
    /** この画面が引き受ける。ほかの画面が引き受けている間は take（本人が押した・Peer 自身が移った）のときだけ。終わっていれば最後の返りを 1 度だけ受け取る（startRun・advanceRun の返りで終わりまで受け取ったときも、受け取ったと言うために呼ぶ。言うまで返りは残る）。hand は画面の手: true = 取る・延ばす / false = 引き受けたまま空けて後ろへ回す / 省く = 触らない（hand の付いた物は、もう引き受けている画面からだけ効く） POST /place-member/runs/:id/claim */
    claimRun: (id: string, input: { tab: string; take?: boolean; hand?: boolean }) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoRunState>("POST", `/place-member/runs/${pathParam(id, "id")}/claim`, input),
    /** この画面が離れる（頼みは止めない・画面の手も空ける） POST /place-member/runs/:id/release */
    releaseRun: (id: string, input: { tab: string; done?: string[] }) =>
      tx.request<{ released: boolean }>("POST", `/place-member/runs/${pathParam(id, "id")}/release`, input),
    /** 本人が頼みを止める（走っている回もやめる） POST /place-member/runs/:id/stop */
    stopRun: (id: string) =>
      tx.request<{ stopped: boolean }>("POST", `/place-member/runs/${pathParam(id, "id")}/stop`),
    /** Peer の操作モードを始める（頼みの文と行ける所から段の並びを決める・AI を呼ぶ・動いている run が在れば replace のときだけ） POST /place-member/screen-runs */
    startScreenRun: (input: import("@qaito/schemas/personal-coco").CocoScreenStartInput) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoScreenStartResult>("POST", `/place-member/screen-runs`, input),
    /** 今の段の欄の値を決めて保存待ちにする（今の段の formKey と合うときだけ・AI を呼ぶ・値はサーバーに残さない） POST /place-member/screen-runs/current/fill */
    fillScreenStep: (input: import("@qaito/schemas/personal-coco").CocoScreenFillInput) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoScreenFillResult>("POST", `/place-member/screen-runs/current/fill`, input),
    /** Peer の今の操作モード（再読み込みのあとに取り直す・読むだけ・期限の過ぎた物は ended で知らせる） GET /place-member/screen-runs/current */
    getScreenRun: () =>
      tx.request<import("@qaito/schemas/personal-coco").CocoScreenCurrentResult>("GET", `/place-member/screen-runs/current`),
    /** 人の〔保存〕が通った合図で次の段へ（今の段の合図の鍵とフォームの鍵が合い、保存待ちのときだけ・合わなければ 409） POST /place-member/screen-runs/current/saved */
    markScreenRunSaved: (input: import("@qaito/schemas/personal-coco").CocoScreenSavedInput) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoScreenSavedResult>("POST", `/place-member/screen-runs/current/saved`, input),
    /** Peer の今の操作モードを止める（人の「やめる」・サインアウト） POST /place-member/screen-runs/current/stop */
    stopScreenRun: (input: import("@qaito/schemas/personal-coco").CocoScreenStopInput) =>
      tx.request<{ stopped: boolean }>("POST", `/place-member/screen-runs/current/stop`, input),
    /** 承認待ちを決める（承認した物を実行・やめた物を閉じる） POST /place-member/ask/:runId/decide */
    decideAsk: (runId: string, input: import("@qaito/schemas/personal-coco").CocoAskDecideInput) =>
      tx.request<import("@qaito/schemas/personal-coco").CocoAskResult>("POST", `/place-member/ask/${pathParam(runId, "runId")}/decide`, input),
    /** 本人の CoCo の勧め（連絡の箱・view = open / all） GET /place-member/suggestions */
    listSuggestions: (params?: Partial<import("@qaito/schemas/personal-coco-patrol").ListCocoSuggestionsQuery>) =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoSuggestion[]>("GET", `/place-member/suggestions${buildQueryString(params)}`),
    /** 勧めへの返事（seen / accept / later / dismiss・accept は askText を返す） POST /place-member/suggestions/:id/respond */
    respondSuggestion: (id: string, input: import("@qaito/schemas/personal-coco-patrol").RespondCocoSuggestionInput) =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").RespondCocoSuggestionResult>("POST", `/place-member/suggestions/${pathParam(id, "id")}/respond`, input),
    /** 開いたときの見回り（間の判定はサーバー・読むだけ） POST /place-member/patrol */
    patrol: () =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoPatrolResult>("POST", `/place-member/patrol`),
    /** 本人の CoCo の活動の記録（見た・勧めた・返事） GET /place-member/activity */
    activity: (params?: Partial<import("@qaito/schemas/personal-coco-patrol").ListCocoActivityQuery>) =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoActivityEntry[]>("GET", `/place-member/activity${buildQueryString(params)}`),
    /** 見える業務の手引きの見出し GET /place-member/guides */
    listGuides: () =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoGuideHeading[]>("GET", `/place-member/guides`),
    /** 業務の手引き 1 件 GET /place-member/guides/:id */
    getGuide: (id: string) =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoGuide>("GET", `/place-member/guides/${pathParam(id, "id")}`),
    /** 組織・事業所の業務の手引きを書く（事業所の管理者だけ） PUT /place-member/guides */
    saveGuide: (input: import("@qaito/schemas/personal-coco-patrol").SaveCocoGuideInput) =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoGuide>("PUT", `/place-member/guides`, input),
    /** 組織・事業所の業務の手引きを消す（事業所の管理者だけ・運営の標準は消せない） DELETE /place-member/guides/:id */
    deleteGuide: (id: string) => tx.request<null>("DELETE", `/place-member/guides/${pathParam(id, "id")}`),
    /** 本人が CoCo に預けた仕事 GET /place-member/tasks */
    listTasks: (params?: Partial<import("@qaito/schemas/personal-coco-patrol").ListCocoTasksQuery>) =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoTask[]>("GET", `/place-member/tasks${buildQueryString(params)}`),
    /** CoCo に仕事を預ける POST /place-member/tasks */
    entrustTask: (input: import("@qaito/schemas/personal-coco-patrol").EntrustCocoTaskInput) =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoTask>("POST", `/place-member/tasks`, input),
    /** CoCo が聞き返した仕事に本人が答える（進めている に戻し、その場で調べ直す） POST /place-member/tasks/:id/answer */
    answerTask: (id: string, input: import("@qaito/schemas/personal-coco-patrol").AnswerCocoTaskInput) =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoTask>("POST", `/place-member/tasks/${pathParam(id, "id")}/answer`, input),
    /** 預けた仕事を閉じる（done / stopped・本人だけ） POST /place-member/tasks/:id/close */
    closeTask: (id: string, input: import("@qaito/schemas/personal-coco-patrol").CloseCocoTaskInput) =>
      tx.request<import("@qaito/schemas/personal-coco-patrol").CocoTask>("POST", `/place-member/tasks/${pathParam(id, "id")}/close`, input),
    /** その場の手助け（画面の要約から 1 行と /ask に渡す文・黙るなら hint: null） POST /place-member/hint */
    hint: (input: import("@qaito/schemas/personal-coco").GetCocoHintInput) =>
      tx.request<import("@qaito/schemas/personal-coco").GetCocoHintResult>("POST", `/place-member/hint`, input),
    /** 手助けへの返事（お願い / 要らない / この画面では静かに） POST /place-member/hint/respond */
    respondHint: (input: import("@qaito/schemas/personal-coco").RespondCocoHintInput) =>
      tx.request<import("@qaito/schemas/personal-coco").RespondCocoHintResult>("POST", `/place-member/hint/respond`, input),
    /** 頼まれたときの輪の 1 歩（履歴と画面の文脈 → 次の 1 手） POST /place-member/step */
    step: (input: import("@qaito/schemas/place-member").PlaceStepInput) =>
      tx.request<import("@qaito/schemas/place-member").PlaceStepOutput>("POST", `/place-member/step`, input),
    /** 声かけ（声をかけるか・どの事を勧めるか） POST /place-member/decide */
    decide: (input: import("@qaito/schemas/place-member").PlaceDecideInput) =>
      tx.request<import("@qaito/schemas/place-member").PlaceDecision>("POST", `/place-member/decide`, input),
    /** 人の「お願いします」（入力は指示の ID だけ・2 回目は created:false で同じ結果） POST /place-member/execute */
    execute: (input: import("@qaito/schemas/place-member").PlaceExecuteInput) =>
      tx.request<import("@qaito/schemas/place-member").PlaceExecuteResult>("POST", `/place-member/execute`, input),
  };
}
