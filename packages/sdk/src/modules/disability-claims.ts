
import type {
  CalculateDisabilityClaimMonthInput,
  DisabilityCapManagement,
  DisabilityClaimCsv,
  DisabilityClaimCsvParams,
  DisabilityClaimMonth,
  DisabilityClaimMonthParams,
  DisabilityClaimStatus,
  DisabilityProvisionClientsInput,
  DisabilityProvisionConfirmResult,
  DisabilityProvisionMonth,
  GetDisabilityClaimMonthParams,
  ListDisabilityCapManagementsParams,
  SaveDisabilityCapManagementInput,
  SetDisabilityClaimStatusInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createDisabilityClaimsNamespace(tx: SdkTransport) {
  return {
    /** 利用者負担上限額管理 */
    capManagements: {
      /** 1 事業所 × 1 提供月の上限額管理 GET /disability-claims/cap-managements */
      list: (params: ListDisabilityCapManagementsParams) =>
        tx.request<DisabilityCapManagement[]>("GET", `/disability-claims/cap-managements${buildQueryString(params)}`),
      /** 1 人 × 1 提供月の上限額管理を保存する（あれば置き換える）PUT /disability-claims/cap-managements */
      save: (input: SaveDisabilityCapManagementInput) =>
        tx.request<DisabilityCapManagement>("PUT", "/disability-claims/cap-managements", input),
      /** 上限額管理を削除する DELETE /disability-claims/cap-managements/:id */
      delete: (id: string) =>
        tx.request<null>("DELETE", `/disability-claims/cap-managements/${pathParam(id, "id")}`),
    },
    /** サービス提供実績記録票の確定 */
    provisionRecords: {
      /** 実績記録票と確定の状態 GET /disability-claims/provision-records */
      list: (params: DisabilityClaimMonthParams) =>
        tx.request<DisabilityProvisionMonth>("GET", `/disability-claims/provision-records${buildQueryString(params)}`),
      /** 何人かの票を確定する POST /disability-claims/provision-records/confirm */
      confirm: (input: DisabilityProvisionClientsInput) =>
        tx.request<DisabilityProvisionConfirmResult>("POST", "/disability-claims/provision-records/confirm", input),
      /** 確定を外す POST /disability-claims/provision-records/unconfirm */
      unconfirm: (input: DisabilityProvisionClientsInput) =>
        tx.request<{ unconfirmed: string[] }>("POST", "/disability-claims/provision-records/unconfirm", input),
    },
    /** 1 か月の請求（束と明細書） */
    month: {
      /** 1 事業所 × 1 提供月の束と明細書 GET /disability-claims/month */
      get: (params: GetDisabilityClaimMonthParams) =>
        tx.request<DisabilityClaimMonth>("GET", `/disability-claims/month${buildQueryString(params)}`),
      /** 記録と受給者証から計算して保存する（作成中だけ）POST /disability-claims/month/calculate */
      calculate: (input: CalculateDisabilityClaimMonthInput) =>
        tx.request<DisabilityClaimMonth>("POST", "/disability-claims/month/calculate", input),
      /** 確定・確定を外す・CSV を出した・送った PATCH /disability-claims/batches/:id/status */
      setStatus: (id: string, input: SetDisabilityClaimStatusInput) =>
        tx.request<{ id: string; status: DisabilityClaimStatus }>("PATCH", `/disability-claims/batches/${pathParam(id, "id")}/status`, input),
      /** 確定した束の、国保連に出す CSV GET /disability-claims/batches/:id/csv */
      csv: (id: string, params?: DisabilityClaimCsvParams) =>
        tx.request<DisabilityClaimCsv>("GET", `/disability-claims/batches/${pathParam(id, "id")}/csv${buildQueryString(params)}`),
    },
  };
}
