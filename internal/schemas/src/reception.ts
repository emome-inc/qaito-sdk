import { z } from "zod";
import { SLACK_WEBHOOK_URL_PREFIX, isAllowedSlackWebhookUrl } from "./notify-channel";

export const RECEPTION_LOG_KINDS = ["specific", "general", "delivery"] as const;
export type ReceptionLogKind = (typeof RECEPTION_LOG_KINDS)[number];

export const RECEPTION_VISITOR_COMPANY_MAX = 200;
export const RECEPTION_VISITOR_NAME_MAX = 200;
export const RECEPTION_NOTIFY_ERROR_CODE_MAX = 50;
export const RECEPTION_TARGET_LABEL_MAX = 100;
export const RECEPTION_CREDENTIAL_VALUE_MAX = 1000;

/**
 * 通知の最後の失敗の種類（`reception_logs.notify_error_code`・本文なし）。
 * - `no_target`: 事業所に有効な通知先が 1 件も無い
 * - `credential_missing`: 通知先は設定されているが鍵（Slack の Webhook URL）が無い・消えている
 * - `slack_failed`: Slack への送信そのものが失敗した（Webhook が 4xx/5xx・到達不可）
 * - `channel_unavailable`: まだ実装していないチャネル（email / line_group）の通知先しか無い・Piazza のチャンネルが消えた / アーカイブされた
 * - `piazza_failed`: Piazza への投稿が失敗した（チャンネルが使えない場合は `channel_unavailable`）
 * - `internal_error`: それ以外の予期しない失敗
 */
export const RECEPTION_NOTIFICATION_ERROR_CODES = [
  "no_target",
  "credential_missing",
  "slack_failed",
  "channel_unavailable",
  "piazza_failed",
  "internal_error",
] as const;
export type ReceptionNotificationErrorCode = (typeof RECEPTION_NOTIFICATION_ERROR_CODES)[number];

/**
 * 外へ送った記録（`tool.reception_notifications`）の 1 試行の状態。Slack も Piazza（システムのメンバーの名義）も
 * 受付の処理の中でその場で送るので、`sent` / `failed` だけが入る。
 */
export const RECEPTION_NOTIFICATION_STATUSES = ["sent", "failed"] as const;
export type ReceptionNotificationStatus = (typeof RECEPTION_NOTIFICATION_STATUSES)[number];

/** GET /reception/notifications（送った記録の一覧・失敗の確認用） */
export const listReceptionNotificationsQuerySchema = z.object({
  facilityId: z.string().uuid().optional(),
  logId: z.string().uuid().optional(),
  status: z.enum(RECEPTION_NOTIFICATION_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ListReceptionNotificationsQuery = z.output<typeof listReceptionNotificationsQuerySchema>;

/**
 * GET /reception/staff（受付で出す担当者の一覧・来社記録の取り次ぎ先の名前）。
 * 受付の権限（`reception:read`）だけで引ける最小の形（id・氏名・ふりがな・在籍の状態）。住所・連絡先は返さない。
 * `facilityId` を渡すとその事業所に今発令されている人だけ。`status` は職員の在籍の状態（省略で全部）
 */
export const RECEPTION_STAFF_STATUSES = ["active", "inactive", "retired"] as const;
export type ReceptionStaffStatus = (typeof RECEPTION_STAFF_STATUSES)[number];

export const listReceptionStaffQuerySchema = z.object({
  facilityId: z.string().uuid().optional(),
  status: z.enum(RECEPTION_STAFF_STATUSES).optional(),
});
export type ListReceptionStaffQuery = z.output<typeof listReceptionStaffQuerySchema>;

/** GET /reception/staff の 1 行 */
export type ReceptionStaffMember = {
  readonly id: string;
  readonly familyName: string;
  readonly givenName: string;
  readonly familyNameKana: string | null;
  readonly givenNameKana: string | null;
  readonly status: ReceptionStaffStatus;
};

const visitorLine = (max: number) =>
  z
    .string()
    .max(max)
    .transform((s) => s.replace(/[\r\n\t\u2028\u2029]+/g, " ").replace(/ {2,}/g, " ").trim());

export const createReceptionLogSchema = z
  .object({
    facilityId: z.string().uuid(),
    kind: z.enum(RECEPTION_LOG_KINDS),
    visitorCompany: visitorLine(RECEPTION_VISITOR_COMPANY_MAX).nullable().optional(),
    visitorName: visitorLine(RECEPTION_VISITOR_NAME_MAX).nullable().optional(),
    /** 呼び出す担当者（任意。配達でも指定できる） */
    staffId: z.string().uuid().nullable().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "delivery") return;
    if (!v.visitorName?.trim()) {
      ctx.addIssue({ code: "custom", message: "お名前は必須です", path: ["visitorName"] });
    }
  });
export type CreateReceptionLogInput = z.input<typeof createReceptionLogSchema>;

export const listReceptionLogsQuerySchema = z.object({
  facilityId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ListReceptionLogsQuery = z.output<typeof listReceptionLogsQuerySchema>;

/**
 * 増やせる形: 今日実装するのは `slack` だけだが、CHECK・Zod は 4 チャネルぶん先に持つ
 * （行を足すだけでチャネルを増やせるように。実装するまでは `channel_unavailable` で縮退する）。
 */
export const RECEPTION_NOTIFY_CHANNELS = ["slack", "email", "line_group", "piazza"] as const;
export type ReceptionNotifyChannel = (typeof RECEPTION_NOTIFY_CHANNELS)[number];

/** 通知先に同居する鍵の種類（今日は slack_webhook_url の 1 本。増やすチャネルの鍵は expand で足す）。 */
export const RECEPTION_NOTIFY_CREDENTIAL_KINDS = ["slack_webhook_url"] as const;
export type ReceptionNotifyCredentialKind = (typeof RECEPTION_NOTIFY_CREDENTIAL_KINDS)[number];

export const RECEPTION_SLACK_WEBHOOK_URL_PREFIX = SLACK_WEBHOOK_URL_PREFIX;

/** Slack の Webhook URL か（宛先ドメイン固定。規律は電話受付と同じ 1 本・`./notify-channel`） */
export { isAllowedSlackWebhookUrl };

const notifyTargetCommon = {
  label: z.string().trim().max(RECEPTION_TARGET_LABEL_MAX).nullable().optional(),
};

/**
 * POST /reception/facilities/:facilityId/notify-targets（チャネルごとに宛先が排他）。
 *
 * `slack` だけ値（`webhookUrl`）が平文で来る。サーバの中で KMS 暗号化してから保存し、応答には
 * 末尾 4 文字（`last4`）しか返さない。`isAllowedSlackWebhookUrl` の形式検証は Zod の外（module.ts）で行う
 * （setReceptionCredential と同じ規律 ── 1 つの discriminated union の枝だけに .refine を重ねられないため）。
 */
export const createReceptionNotifyTargetSchema = z.discriminatedUnion("channel", [
  z.object({
    ...notifyTargetCommon,
    channel: z.literal("slack"),
    /** Slack の Incoming Webhook URL（平文。サーバの中で暗号化してから保存する） */
    webhookUrl: z.string().trim().min(1).max(RECEPTION_CREDENTIAL_VALUE_MAX),
  }),
  z.object({
    ...notifyTargetCommon,
    channel: z.literal("line_group"),
    /** LINE のグループ ID */
    value: z.string().trim().min(1).max(100),
  }),
  z
    .object({
      ...notifyTargetCommon,
      channel: z.literal("email"),
      /** 職員でないメールアドレス（共有の窓口） */
      value: z.string().trim().max(254).email().optional(),
      /** 職員（会社のメールに送る） */
      staffId: z.string().uuid().optional(),
    })
    .refine((v) => (v.value ? 1 : 0) + (v.staffId ? 1 : 0) === 1, {
      message: "メールの宛先は、職員かメールアドレスのどちらか 1 つです",
      path: ["value"],
    }),
  z.object({
    ...notifyTargetCommon,
    channel: z.literal("piazza"),
    /** Piazza のチャンネル（設定する人が見えるチャンネルだけ） */
    messageChannelId: z.string().uuid(),
  }),
]);
export type CreateReceptionNotifyTargetInput = z.input<typeof createReceptionNotifyTargetSchema>;

/**
 * PATCH /reception/notify-targets/:id（宛先の種類〔channel〕は変えない。変えるときは作り直す）。
 *
 * `webhookUrl` は `channel: "slack"` の通知先だけ有効（他チャネルの行に送ると `INVALID_INPUT`）。
 * 入れ替えると前の暗号文は消え、新しい Webhook URL を暗号化して保存し直す（応答の `last4` が変わる）。
 */
export const updateReceptionNotifyTargetSchema = z.object({
  label: z.string().trim().max(RECEPTION_TARGET_LABEL_MAX).nullable().optional(),
  webhookUrl: z.string().trim().min(1).max(RECEPTION_CREDENTIAL_VALUE_MAX).optional(),
});
export type UpdateReceptionNotifyTargetInput = z.input<typeof updateReceptionNotifyTargetSchema>;

export const RECEPTION_SLACK_USER_ID_PATTERN = /^U[A-Z0-9]{2,20}$/;

/** Slack のユーザー ID の形か（`<@U063BSQ765A>` のメンションに使う値）。 */
export function isValidSlackUserId(value: string): boolean {
  return RECEPTION_SLACK_USER_ID_PATTERN.test(value);
}

export type ReceptionLog = {
  readonly id: string;
  readonly facilityId: string;
  readonly kind: ReceptionLogKind;
  readonly visitorCompany: string | null;
  readonly visitorName: string | null;
  readonly staffId: string | null;
  readonly notifiedAt: string | null;
  readonly notifyErrorCode: ReceptionNotificationErrorCode | null;
  readonly createdAt: string;
};

export type ReceptionNotifyTarget = {
  readonly id: string;
  readonly facilityId: string;
  readonly channel: ReceptionNotifyChannel;
  readonly label: string | null;
  readonly value: string | null;
  readonly staffId: string | null;
  readonly messageChannelId: string | null;
  /** 鍵（Slack の Webhook URL）の末尾 4 文字。`channel !== "slack"` の行は null（値そのものは返さない） */
  readonly last4: string | null;
  /** 最後にテスト送信した日時（まだ一度も試していなければ null。phone の lastTestAt と同じ規律） */
  readonly lastTestAt: string | null;
  /** 最後のテスト送信の失敗の種類（成功・未送信は null） */
  readonly lastTestErrorCode: ReceptionNotificationErrorCode | null;
};

/** 外へ送った記録の 1 行（1 試行 = 1 行。本文・宛先は持たない）。 */
export type ReceptionNotification = {
  readonly id: string;
  readonly logId: string;
  readonly facilityId: string;
  /** 通知先が 1 件も無いときだけ null（status = failed・errorCode = no_target） */
  readonly targetId: string | null;
  readonly channel: ReceptionNotifyChannel;
  readonly status: ReceptionNotificationStatus;
  readonly errorCode: ReceptionNotificationErrorCode | null;
  readonly attemptedAt: string;
};

/** テスト送信の結果（POST /reception/notify-targets/:id/test の応答）。 */
export type ReceptionNotifyTestResult = { readonly ok: true } | { readonly ok: false; readonly errorCode: ReceptionNotificationErrorCode };
