
import type {
  CreateReceptionLogInput,
  CreateReceptionNotifyTargetInput,
  ListReceptionLogsParams,
  ListReceptionNotificationsParams,
  ListReceptionStaffParams,
  ReceptionLog,
  ReceptionNotification,
  ReceptionNotifyTarget,
  ReceptionNotifyTestResult,
  ReceptionPermissionContext,
  ReceptionStaffMember,
  UpdateReceptionNotifyTargetInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createReceptionNamespace(tx: SdkTransport) {
  return {
    /** 画面の出し分けの材料（組織の管理者か・書けるか・消せるか）GET /reception/permission-context */
    permissionContext: () => tx.request<ReceptionPermissionContext>("GET", "/reception/permission-context"),
    /** 来社記録 */
    logs: {
      /** 来社記録の一覧（新しい順）GET /reception/logs */
      list: (params?: ListReceptionLogsParams) =>
        tx.request<ReceptionLog[]>("GET", `/reception/logs${buildQueryString(params)}`),
      /** 来社記録 1 件 GET /reception/logs/:id */
      get: (id: string) => tx.request<ReceptionLog>("GET", `/reception/logs/${pathParam(id, "id")}`),
      /** 来社を受け付ける（作成と同じ呼び出しの中で通知も試みる）POST /reception/logs */
      create: (input: CreateReceptionLogInput) => tx.request<ReceptionLog>("POST", "/reception/logs", input),
      /** 来社記録を消す（論理削除）DELETE /reception/logs/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/reception/logs/${pathParam(id, "id")}`),
    },
    /** 外へ送った記録（Slack の結果と Piazza の送る待ち・結果。失敗の確認用） */
    notifications: {
      /** 外へ送った記録の一覧（新しい順・status: "failed" で失敗だけ）GET /reception/notifications */
      list: (params?: ListReceptionNotificationsParams) =>
        tx.request<ReceptionNotification[]>("GET", `/reception/notifications${buildQueryString(params)}`),
    },
    /** 受付で出す担当者（受付の権限だけで引ける・氏名とふりがなだけ） */
    staff: {
      /** 受付で出す担当者の一覧（ふりがな順・facilityId / status で絞る）GET /reception/staff */
      list: (params?: ListReceptionStaffParams) =>
        tx.request<ReceptionStaffMember[]>("GET", `/reception/staff${buildQueryString(params)}`),
    },
    /** 通知先（送れるのは Slack と Piazza〔どちらもその場で〕。LINE は登録できない） */
    notifyTargets: {
      /** 事業所の通知先（鍵は last4 しか含まない）GET /reception/facilities/:facilityId/notify-targets */
      list: (facilityId: string) =>
        tx.request<ReceptionNotifyTarget[]>("GET", `/reception/facilities/${pathParam(facilityId, "facilityId")}/notify-targets`),
      /** 足す（チャネルごとに宛先が排他。slack は webhookUrl を平文で渡しサーバが暗号化する）POST /reception/facilities/:facilityId/notify-targets */
      create: (facilityId: string, input: CreateReceptionNotifyTargetInput) =>
        tx.request<ReceptionNotifyTarget>("POST", `/reception/facilities/${pathParam(facilityId, "facilityId")}/notify-targets`, input),
      /** 表示名・slack の webhookUrl を直す（宛先の種類は変えない）PATCH /reception/notify-targets/:id */
      update: (id: string, input: UpdateReceptionNotifyTargetInput) =>
        tx.request<ReceptionNotifyTarget>("PATCH", `/reception/notify-targets/${pathParam(id, "id")}`, input),
      /** 消す（論理削除・鍵も一緒に消える）DELETE /reception/notify-targets/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/reception/notify-targets/${pathParam(id, "id")}`),
      /** テスト送信（固定文言のみ。来訪者の情報は含まない）POST /reception/notify-targets/:id/test */
      test: (id: string) =>
        tx.request<ReceptionNotifyTestResult>("POST", `/reception/notify-targets/${pathParam(id, "id")}/test`),
    },
  };
}
