import { z } from "zod";
import { peerScreenKeySchema } from "./peer-screens";

/** 写しの全部の大きさ（JSON の字数）の上限 */
export const PEER_SCREEN_READ_JSON_MAX = 16_000;
/** 表の先頭の行の数 */
export const PEER_SCREEN_READ_ROWS = 5;

const s = (max: number) => z.string().max(max);

/** その場かぎりの番号（同じ読みの中だけで効く） */
export const peerScreenRefSchema = z.string().regex(/^r[1-9][0-9]{0,3}$/);
const ref = peerScreenRefSchema.optional();

/** 値を伏せた欄（名前だけ） */
const withheld = z.literal(true).optional();

/** 欄の種類（受け口の外の欄にも付ける）。file = ファイルを選ぶ欄（Peer は選べない・人に任せる） */
const fieldKind = z.enum(["text", "textarea", "number", "date", "select", "check", "choice", "file"]);
/** 選ぶ欄の候補（20 まで） */
const options = z.array(z.string().max(40)).max(20).optional();

export const peerScreenReadFieldSchema = z
  .object({
    label: s(60),
    value: s(400),
    kind: fieldKind.optional(),
    options,
    ref,
    /** 値を伏せた（秘密・要配慮の印）。value は空 */
    withheld,
  })
  .strict();

export const peerScreenReadFormFieldSchema = z
  .object({
    label: s(60),
    kind: z.enum(["text", "textarea", "number", "date", "select", "check", "choice"]),
    value: s(400),
    required: z.boolean(),
    editable: z.boolean(),
    ref,
    withheld,
  })
  .strict();

export const peerScreenReadSchema = z
  .object({
    /** 今いる画面の台帳の鍵（web が分かるときだけ） */
    key: peerScreenKeySchema.optional(),
    /** アプリの名前（顧客管理 など） */
    app: s(40).optional(),
    /** 開いているダイアログを読んだ（画面の本文ではなく、上に重なった面） */
    dialog: z.boolean(),
    /** 見出し（h1〜h4・上から順） */
    headings: z.array(s(80)).max(30),
    /** タブの組（role=tablist か、今の画面の印 aria-current の付いたナビ）。current = 今のタブ */
    tabs: z
      .array(z.object({ label: s(60).optional(), items: z.array(z.object({ name: s(40), ref }).strict()).max(20), current: s(40).nullable() }).strict())
      .max(6),
    /** 見ている節（題と、欄の名前と値 = dl の dt / dd） */
    sections: z.array(z.object({ title: s(80), fields: z.array(peerScreenReadFieldSchema).max(40) }).strict()).max(30),
    /** Peer が入れられるフォーム（data-peer-form）の欄と今の値 */
    forms: z.array(z.object({ formKey: s(100), fields: z.array(peerScreenReadFormFieldSchema).max(60) }).strict()).max(4),
    /** 日を選ぶ格子（role=grid・カレンダーの月・暦のポップアップ）。日のマスごとに ref。selected = 選んでいる日・current = 今日 */
    grids: z
      .array(
        z
          .object({
            label: s(60),
            cells: z.array(z.object({ name: s(40), ref, selected: z.literal(true).optional(), current: z.literal(true).optional() }).strict()).max(42),
          })
          .strict(),
      )
      .max(3)
      .optional(),
    /** 表（題・列・見えている行の数・全体の件数・先頭の行） */
    tables: z
      .array(
        z
          .object({
            title: s(80).optional(),
            columns: z.array(s(40)).max(30),
            shown: z.number().int().nonnegative(),
            total: z.number().int().nonnegative().optional(),
            rows: z.array(z.object({ cells: z.array(s(80)).max(30), ref }).strict()).max(PEER_SCREEN_READ_ROWS),
          })
          .strict(),
      )
      .max(4),
    /** 画面に出ているエラー・注意の文（role=alert・bf-ui の Feedback の error・入力の不備）。保存が断られた理由をモデルが読む */
    alerts: z.array(s(200)).max(10).optional(),
    /** 押せる物（ボタン・リンク・タブ以外） */
    actions: z.array(z.object({ name: s(40), kind: z.enum(["button", "link"]), ref }).strict()).max(40),
    /** 上限を超えて削った */
    truncated: z.boolean(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (JSON.stringify(v).length > PEER_SCREEN_READ_JSON_MAX) ctx.addIssue({ code: "custom", message: "screen read too large" });
  });
export type PeerScreenRead = z.infer<typeof peerScreenReadSchema>;
export type PeerScreenReadField = z.infer<typeof peerScreenReadFieldSchema>;
export type PeerScreenReadFormField = z.infer<typeof peerScreenReadFormFieldSchema>;
export type PeerScreenRef = z.infer<typeof peerScreenRefSchema>;

/** ref で頼む画面の操作（act_on_screen の 1 手）。scroll は ref か向き・wait は ms（上限 3 秒） */
export const peerScreenActSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("click"), ref: peerScreenRefSchema }).strict(),
  z.object({ op: z.literal("type"), ref: peerScreenRefSchema, text: z.string().max(2000) }).strict(),
  z.object({ op: z.literal("select"), ref: peerScreenRefSchema, value: z.string().max(200) }).strict(),
  z.object({ op: z.literal("key"), key: z.enum(["Enter", "Escape", "Tab", "ArrowDown", "ArrowUp"]), ref: peerScreenRefSchema.optional() }).strict(),
  z.object({ op: z.literal("scroll"), ref: peerScreenRefSchema.optional(), dir: z.enum(["up", "down"]).optional() }).strict(),
  z.object({ op: z.literal("wait"), ms: z.number().int().min(0).max(3000) }).strict(),
]);
export type PeerScreenAct = z.infer<typeof peerScreenActSchema>;

/**
 * 1 手の結果。done = やった・stale = ref が古い（画面が変わった・読み直す）・missing = その ref は無い・
 * refused = できなかった（読むだけの欄・選べない値・秘密の欄）・yielded = 人が同じ欄に触れたので手を引いた・stopped = 人が止めた
 */
export type PeerScreenActResult = { readonly outcome: "done" | "stale" | "missing" | "refused" | "yielded" | "stopped"; readonly note?: string };
