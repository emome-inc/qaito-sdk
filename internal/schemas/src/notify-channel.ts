
/** 通知先のチャネル（DB の CHECK と同じ並び）。 */
export const NOTIFY_CHANNELS = ["line_group", "slack", "email", "piazza"] as const;
export type NotifyChannel = (typeof NOTIFY_CHANNELS)[number];

/** Slack の Incoming Webhook の URL の接頭辞（宛先ドメイン固定。ほかは保存も送信もしない）。 */
export const SLACK_WEBHOOK_URL_PREFIX = "https://hooks.slack.com/";

/** Slack の Webhook URL か（接頭辞と空白だけを見る。送る直前は api の `isSafeSlackWebhookUrl` が URL として見直す）。 */
export function isAllowedSlackWebhookUrl(url: string): boolean {
  return url.startsWith(SLACK_WEBHOOK_URL_PREFIX) && !/\s/.test(url);
}

/** Slack の制御文字（`&` `<` `>`）を逃がす。`<!channel>`・`<@U…>`・リンクの書式を本文から作らせない。 */
export function escapeSlackControlChars(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** 日時（ISO 8601）を JST の `YYYY/MM/DD HH:mm` にする。 */
export function jstMinuteLabel(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}/${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}
