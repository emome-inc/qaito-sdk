import { z } from "zod";

/** 画面の鍵（`{アプリ}.{画面}`・web の台帳の key） */
export const peerScreenKeySchema = z.string().max(80).regex(/^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/);
export type PeerScreenKey = z.infer<typeof peerScreenKeySchema>;

const slug = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
const label = (max: number) => z.string().trim().min(1).max(max);

/** 道の穴（1 人の画面の ID・その画面の 1 件の ID〔計画書・会議・記録など〕・日・月） */
export const PEER_SCREEN_IDS = ["clientId", "staffId", "id", "date", "month"] as const;
export type PeerScreenId = (typeof PEER_SCREEN_IDS)[number];
/** 任意で受けてよい穴（カレンダー・日次・月の一覧で、目当ての日・月へ開く） */
export const PEER_SCREEN_OPTIONAL_IDS = ["date", "month"] as const;

/** 一覧の事業所の範囲。current = 今選んでいる事業所（既定）・all = 組織の全体 */
export const PEER_OPEN_FACILITY_SCOPES = ["current", "all"] as const;
export type PeerOpenFacilityScope = (typeof PEER_OPEN_FACILITY_SCOPES)[number];

export const PEER_SCREENS_MAX = 800;
/** 台帳の全部の大きさ（JSON の字数）の上限 */
export const PEER_SCREENS_JSON_MAX = 400_000;

export const peerScreenFormSchema = z
  .object({
    /** data-peer-form の値（web の画面の操作が開くフォーム） */
    formKey: z.string().regex(/^[a-z][a-z0-9._:-]{0,99}$/),
    title: label(60),
    /** そのフォームが在るタブ（tabs の 1 つ）・節（sections の 1 つ）。無ければ既定 */
    tab: slug.optional(),
    section: slug.optional(),
  })
  .strict();

/** 台帳の 1 画面 */
export const peerScreenSchema = z
  .object({
    key: peerScreenKeySchema,
    /** 表示権の鍵（resolveAppAccess の slug）。null = ポータル（全員） */
    app: slug.nullable(),
    /** 中のデータの read の scope。null = scope の要らない画面 */
    scope: z.string().regex(/^[a-z][a-z0-9-]{0,39}:read$/).nullable(),
    /** 画面の名前（確かめの文・会話に使う） */
    title: label(60),
    /** 何が見られるか・何ができるか（AI の判断の材料） */
    shows: label(200),
    /** どんな時に開くと良いか（任意） */
    when: label(120).optional(),
    /** この画面でできる主な操作（何を押すと何が起きるか・1 行） */
    does: label(200).optional(),
    /** 直に開けないとき（id を知らない）に、親の画面のどこを押すと来るか（ナビに無い画面の行き方・1 行） */
    from: label(200).optional(),
    /** 道の穴（要る ID） */
    ids: z.array(z.enum(PEER_SCREEN_IDS)).max(PEER_SCREEN_IDS.length).optional(),
    /** 受けてもよい日・月（在っても無くてもよい・無ければ画面の既定の日 / 月） */
    optional: z.array(z.enum(PEER_SCREEN_OPTIONAL_IDS)).max(PEER_SCREEN_OPTIONAL_IDS.length).optional(),
    /** 事業所の範囲で絞る一覧か（引数 facility を受ける・確かめの文に範囲の名前が要る） */
    list: z.boolean().optional(),
    /** 言葉で絞れる一覧か（引数 q を受ける） */
    search: z.boolean().optional(),
    /** 中のタブ・節の鍵（引数 tab / section に渡せる物） */
    tabs: z.array(slug).max(20).optional(),
    sections: z.array(slug).max(40).optional(),
    /** この画面で Peer が入れられるフォーム（開いてから入れる = open_screen の fill） */
    forms: z.array(peerScreenFormSchema).max(40).optional(),
  })
  .strict();
export type PeerScreen = z.infer<typeof peerScreenSchema>;

/** ask の本文で web が送る台帳（全部・固定の順）と今いる画面 */
export const peerScreensInputSchema = z
  .object({
    ledger: z.array(peerScreenSchema).min(1).max(PEER_SCREENS_MAX),
    /** 本人が入れる鍵（web が表示権と scope で組む）。api は自分の再判定（openablePeerScreenKeys）との両方で落とす */
    openable: z.array(peerScreenKeySchema).max(PEER_SCREENS_MAX),
    /** 今いる画面の鍵（台帳に在る物。無ければ省く） */
    current: peerScreenKeySchema.optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (JSON.stringify(v.ledger).length > PEER_SCREENS_JSON_MAX) ctx.addIssue({ code: "custom", message: "ledger too large" });
    const seen = new Set<string>();
    for (const s of v.ledger) {
      if (seen.has(s.key)) ctx.addIssue({ code: "custom", message: "duplicate key" });
      seen.add(s.key);
    }
    if (v.current !== undefined && !seen.has(v.current)) ctx.addIssue({ code: "custom", message: "current not in ledger" });
    if (v.openable.some((k) => !seen.has(k))) ctx.addIssue({ code: "custom", message: "openable not in ledger" });
  });
export type PeerScreensInput = z.infer<typeof peerScreensInputSchema>;

/** open_screen の引数（全部の画面に共通の小さな形・画面ごとに台帳で確かめる） */
export const peerOpenParamsSchema = z
  .object({
    clientId: z.string().uuid().optional(),
    staffId: z.string().uuid().optional(),
    id: z.string().uuid().optional(),
    date: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/).optional(),
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
    facility: z.enum(PEER_OPEN_FACILITY_SCOPES).optional(),
    q: z.string().trim().min(1).max(40).optional(),
    tab: slug.optional(),
    section: slug.optional(),
  })
  .strict();
export type PeerOpenParams = z.infer<typeof peerOpenParamsSchema>;

/** 画面を開く頼み（鍵と確かめ済みの引数） */
export type PeerOpenRequest = { readonly key: PeerScreenKey; readonly params: PeerOpenParams };

/**
 * 鍵と引数を台帳で確かめる（URL を作る前の唯一の関門。web も api も同じ関数を通す）。
 * 台帳に無い鍵・形の合わない引数・台帳に無い穴・穴の欠け・一覧でない画面の facility・言葉で絞れない画面の q・
 * tabs / sections に無い鍵は null
 */
export function parsePeerOpen(ledger: readonly PeerScreen[], key: unknown, params: unknown): PeerOpenRequest | null {
  const s = ledger.find((x) => x.key === key);
  if (!s) return null;
  const p = peerOpenParamsSchema.safeParse(params ?? {});
  if (!p.success) return null;
  const ids = s.ids ?? [];
  const optional: readonly string[] = s.optional ?? [];
  for (const id of PEER_SCREEN_IDS) {
    const has = p.data[id] !== undefined;
    if (ids.includes(id) ? !has : has && !optional.includes(id)) return null;
  }
  if (p.data.facility !== undefined && s.list !== true) return null;
  if (p.data.q !== undefined && s.search !== true) return null;
  if (p.data.tab !== undefined && !(s.tabs ?? []).includes(p.data.tab)) return null;
  if (p.data.section !== undefined && !(s.sections ?? []).includes(p.data.section)) return null;
  return { key: s.key, params: p.data };
}

/** 本人が入れる鍵（表示権の slug の集まり・本人の scope・root）。ポータル（app = null）は全員 */
export function openablePeerScreenKeys(
  ledger: readonly PeerScreen[],
  who: { readonly apps: ReadonlySet<string>; readonly scopes: readonly string[]; readonly isRoot?: boolean },
): PeerScreenKey[] {
  const all = who.isRoot === true || who.scopes.includes("*");
  return ledger
    .filter((s) => all || ((s.app === null || who.apps.has(s.app)) && (s.scope === null || who.scopes.includes(s.scope))))
    .map((s) => s.key);
}

/** 確かめの文の上限 */
export const PEER_OPEN_CONFIRM_MAX = 200;

/**
 * CocoAskResult.open。confirm = Peer が書いた確かめの 1 問（一覧なら範囲の名前が入っていることを api が確かめ済み）。
 * fill = 開いたあと、その画面のフォームに入れる頼みの文（本人の頼みの文そのまま・在れば画面は移ったあと画面の操作を始める）
 */
export type PeerOpenProposal = PeerOpenRequest & {
  readonly confirm: string;
  readonly fill?: { readonly text: string } | null;
  /**
   * 移ったあと同じ会話で続けるための続き（同じ origin の移りのとき、画面はメモリに持ち、移った先の写しを
   * results: [{ id: callId, content: 写しの JSON }] で返す）。別のアプリへの移り（読み直し）では消えるので resume で続ける
   */
  readonly cont?: string;
  readonly callId?: string;
  readonly acts?: Readonly<Record<string, number>>;
};

/**
 * SYSTEM に載せる台帳の文（台帳の順のまま・本人に依らない = プロンプトのキャッシュが効く）。
 * 1 行 1 画面: `鍵｜題｜何が見られるか｜いつ｜要る穴｜一覧｜言葉で絞れる｜tab｜section｜フォーム`
 */
export function peerScreenLedgerText(ledger: readonly PeerScreen[]): string {
  return ledger
    .map((s) => {
      const cols = [s.key, s.title, s.shows];
      if (s.when) cols.push(`いつ: ${s.when}`);
      if (s.does) cols.push(`できる: ${s.does}`);
      if (s.from) cols.push(`行き方: ${s.from}`);
      if (s.ids && s.ids.length > 0) cols.push(`要る: ${s.ids.join(",")}`);
      if (s.optional && s.optional.length > 0) cols.push(`任意: ${s.optional.join(",")}`);
      if (s.list) cols.push("一覧（facility: current|all）");
      if (s.search) cols.push("q で絞れる");
      if (s.tabs && s.tabs.length > 0) cols.push(`tab: ${s.tabs.join(",")}`);
      if (s.sections && s.sections.length > 0) cols.push(`section: ${s.sections.join(",")}`);
      if (s.forms && s.forms.length > 0) {
        cols.push(`フォーム: ${s.forms.map((f) => `${f.formKey}=${f.title}${f.tab ? `@${f.tab}${f.section ? `/${f.section}` : ""}` : ""}`).join(" / ")}`);
      }
      return cols.join("｜");
    })
    .join("\n");
}

/** 移った先で輪を続ける印（open_screen で移った回数・URL の peer_run / peer_hop から画面が読む） */
export const PEER_HOPS_MAX = 8;

export const PEER_BROWSER_TOOLS = ["read_screen", "click", "type", "select", "key", "scroll", "wait"] as const;
export type PeerBrowserTool = (typeof PEER_BROWSER_TOOLS)[number];
export type PeerBrowserCall = { readonly id: string; readonly tool: PeerBrowserTool; readonly input: Readonly<Record<string, unknown>> };

/**
 * ブラウザの道具の結果の上限（read_screen の写し PEER_SCREEN_READ_JSON_MAX 16,000 字 + 余白）。
 * peer-screen-read は peer-screens を import するので、ここから import すると読み込みの輪になる（数で持つ・テストで大小を見る）
 */
export const PEER_BROWSER_RESULT_MAX = 20_000;
/** ブラウザの道具の結果（content は文か写しの JSON）。古い ref・見つからない ref は isError で返す */
export const peerBrowserResultSchema = z
  .object({
    id: z.string().min(1).max(100),
    content: z.string().max(PEER_BROWSER_RESULT_MAX),
    isError: z.boolean().optional(),
  })
  .strict();
export type PeerBrowserResult = z.infer<typeof peerBrowserResultSchema>;

/** 会話の続き（cont）の上限。ブラウザのメモリだけが持つ（ストレージ・サーバーに置かない） */
export const PEER_CONT_MAX = 400_000;
