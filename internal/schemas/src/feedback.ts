import { z } from "zod";

/** 種類。`opinion` = ご意見 / `issue` = 障害報告（DB の CHECK と同じ集合）。 */
export const FEEDBACK_KINDS = ["opinion", "issue"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_KIND_LABELS: Record<FeedbackKind, string> = {
  opinion: "ご意見",
  issue: "障害報告",
};

/** 状態。`open` = 未対応 / `in_progress` = 対応中 / `done` = 対応済み（DB の CHECK と同じ集合）。 */
export const FEEDBACK_STATUSES = ["open", "in_progress", "done"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  open: "未対応",
  in_progress: "対応中",
  done: "対応済み",
};

/** 件名の最大文字数。 */
export const FEEDBACK_TITLE_MAX = 200;
/** 本文の最大文字数。 */
export const FEEDBACK_BODY_MAX = 5000;
/** 返事の最大文字数。 */
export const FEEDBACK_RESPONSE_MAX = 5000;
/** 送った画面の URL の最大文字数。 */
export const FEEDBACK_PAGE_URL_MAX = 2000;

/**
 * 送るときに添える画面の画像（ヘッダーのご意見箱で、ブラウザが今見えている範囲を描き直して撮る）。
 * 利用者の名前や記録が写りうるので、要配慮の個人情報の画像として扱う（ログ・監査に中身もキーも出さない）。
 * 置き場は staging の用途 `feedback_screenshot` → 送る口が 3 点（MIME・サイズ・マジックバイト）を確かめて恒久の置き場へ写す。
 */
export const FEEDBACK_SCREENSHOT_MIME: readonly string[] = ["image/webp", "image/jpeg"];
/** 画面の画像の上限（bytes）。 */
export const FEEDBACK_SCREENSHOT_MAX_BYTES = 2 * 1024 * 1024;
/** 撮った画像の長辺（px）。これより大きければ縮めてから送る。 */
export const FEEDBACK_SCREENSHOT_MAX_EDGE = 1600;
/** 撮った画像を WebP / JPEG にするときの画質（0〜1）。 */
export const FEEDBACK_SCREENSHOT_QUALITY = 0.8;

/**
 * 送った画面の URL として受けてよいか（`http:` / `https:` だけ）。
 *
 * `javascript:` / `data:` 等を受けると、受け取った側の画面でリンクにしたときに踏ませられる。
 */
export function isHttpUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === "http:" || url.protocol === "https:";
}

const nonBlank = (max: number, label: string) =>
  z
    .string()
    .max(max, `${label}は ${max} 文字以内で入力してください`)
    .refine((s) => s.trim().length > 0, `${label}は必須です`);

/**
 * ご意見・障害報告を送る。
 *
 * - `anonymous: true` なら送った人を**残さない**（core が `submitted_by` を null にする）
 * - `pageUrl` は障害報告のときだけ意味を持つ（ご意見で送られても core が捨てる）
 * - `screenshotUploadId` は画面の画像（staging の用途 `feedback_screenshot` の ID）。匿名では添えられない
 *   （画面に本人の名前が写る）。断るのはここ 1 か所（画面・REST・SDK で同じ判定）
 */
export const submitFeedbackSchema = z
  .object({
    kind: z.enum(FEEDBACK_KINDS),
    title: z
      .string()
      .trim()
      .min(1, "件名は必須です")
      .max(FEEDBACK_TITLE_MAX, `件名は ${FEEDBACK_TITLE_MAX} 文字以内で入力してください`),
    body: nonBlank(FEEDBACK_BODY_MAX, "本文"),
    /** 匿名で送る（既定: 名前つき） */
    anonymous: z.boolean().default(false),
    /** 障害報告のとき、どの画面で起きたか（任意・http / https のみ） */
    pageUrl: z
      .string()
      .trim()
      .max(FEEDBACK_PAGE_URL_MAX, `URL は ${FEEDBACK_PAGE_URL_MAX} 文字以内で入力してください`)
      .refine(isHttpUrl, "URL は http:// か https:// で始まるものを入力してください")
      .nullable()
      .optional(),
    /** 画面の画像（staging の ID・任意） */
    screenshotUploadId: z.string().uuid().nullable().optional(),
  })
  .refine((v) => !(v.anonymous && v.screenshotUploadId), {
    message: "匿名で送るときは画面の画像を添えられません",
    path: ["screenshotUploadId"],
  });
export type SubmitFeedbackInput = z.infer<typeof submitFeedbackSchema>;

/** 受け取った側の一覧（種類・状態で絞る）。 */
export const listFeedbackQuerySchema = z.object({
  kind: z.enum(FEEDBACK_KINDS).optional(),
  status: z.enum(FEEDBACK_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ListFeedbackQuery = z.infer<typeof listFeedbackQuerySchema>;

/** 自分の分（名前つきで送ったもの）の一覧。 */
export const listMyFeedbackQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
});
export type ListMyFeedbackQuery = z.infer<typeof listMyFeedbackQuerySchema>;

/** 状態を変える。 */
export const setFeedbackStatusSchema = z.object({
  status: z.enum(FEEDBACK_STATUSES),
});
export type SetFeedbackStatusInput = z.infer<typeof setFeedbackStatusSchema>;

/** 返事を書く（書き直しは上書き。空にはしない）。 */
export const respondFeedbackSchema = z.object({
  response: nonBlank(FEEDBACK_RESPONSE_MAX, "返事"),
});
export type RespondFeedbackInput = z.infer<typeof respondFeedbackSchema>;

/** 今日の気分の段階。1 = つらい … 5 = とても良い（DB の CHECK と同じ範囲）。 */
export const DAILY_MOOD_MIN = 1;
export const DAILY_MOOD_MAX = 5;

/** 今日の気分を付ける（1 日 1 回・付けたあとは変えられない）。日はサーバが JST の今日で決める（入力で受けない）。 */
export const setMyMoodTodaySchema = z.object({
  mood: z.number().int().min(DAILY_MOOD_MIN).max(DAILY_MOOD_MAX),
});
export type SetMyMoodTodayInput = z.infer<typeof setMyMoodTodaySchema>;

/** 受け取った側の 1 件。匿名なら `submittedBy` / `submittedByName` は null。 */
export type FeedbackItem = {
  id: string;
  kind: FeedbackKind;
  title: string;
  body: string;
  anonymous: boolean;
  submittedBy: string | null;
  submittedByName: string | null;
  pageUrl: string | null;
  /** 画面の画像が添えてあるか（見るのは `GET /feedback/items/:id/screenshot`。キーは返さない） */
  hasScreenshot: boolean;
  status: FeedbackStatus;
  response: string | null;
  respondedBy: string | null;
  respondedByName: string | null;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** 添えた画面の画像の短い署名つき GET（`GET /feedback/items/:id/screenshot`）。 */
export type FeedbackScreenshotUrl = {
  url: string;
  contentType: string;
  /** URL の期限（ISO 8601） */
  expiresAt: string;
};

/** 自分の分の 1 件（ポータル）。受け取った側の担当者の名前は出さない。 */
export type MyFeedback = {
  id: string;
  kind: FeedbackKind;
  title: string;
  body: string;
  pageUrl: string | null;
  status: FeedbackStatus;
  response: string | null;
  respondedAt: string | null;
  createdAt: string;
};

/** 送った直後の応答。匿名なら本人でも後から見られないので、ID と種類だけを返す。 */
export type SubmittedFeedback = {
  id: string;
  kind: FeedbackKind;
  anonymous: boolean;
  createdAt: string;
};

/** 今日の気分（本人の分）。付けていなければ `mood` は null。`day` は JST の今日（YYYY-MM-DD）。 */
export type MyMoodToday = {
  day: string;
  mood: number | null;
};
