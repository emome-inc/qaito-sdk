
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

/**
 * 監査ログ — 本人の行動ログ（その業務日の件数をモジュールごとに）。対象の ID・中身は返らない。casing = camelCase。
 */
export function createAuditNamespace(tx: SdkTransport) {
  return {
    /** 本人の分 */
    me: {
      /** 本人のその業務日（省くと今日・JST）の行動の件数 GET /audit/me/activity-summary */
      activitySummary: (params?: { day?: string }) =>
        tx.request<import("@qaito/schemas/job-report").MyActivitySummary>("GET", `/audit/me/activity-summary${buildQueryString(params)}`),
      /** 本人の期間の日ごとの行動の件数（62 日まで・今日まで）GET /audit/me/activity-summary/range */
      activitySummaryRange: (params: { from: string; to: string }) =>
        tx.request<import("@qaito/schemas/job-report").MyActivitySummaryRange>("GET", `/audit/me/activity-summary/range${buildQueryString(params)}`),
    },
  };
}
