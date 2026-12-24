
import type {
  CreateDisabilityCopayLimitInput,
  CreateDisabilityProviderEntryInput,
  CreateDisabilityServiceGrantInput,
  CreateDisabilitySupportCertificateInput,
  CreateDisabilitySupportLevelInput,
  DisabilityCopayLimit,
  DisabilityProviderEntry,
  DisabilityServiceGrant,
  DisabilitySupport,
  DisabilitySupportCertificate,
  DisabilitySupportClient,
  DisabilitySupportExpiry,
  DisabilitySupportLevel,
  GetDisabilitySupportParams,
  UpdateDisabilityCopayLimitInput,
  UpdateDisabilityProviderEntryInput,
  UpdateDisabilityServiceGrantInput,
  UpdateDisabilitySupportCertificateInput,
  UpdateDisabilitySupportLevelInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createDisabilitySupportNamespace(tx: SdkTransport) {
  return {
    /** 受給者証が有効な利用者の ID GET /disability-support/clients */
    listClients: () => tx.request<DisabilitySupportClient[]>("GET", "/disability-support/clients"),
    /** 受給者証の期限が近い・切れて 30 日までの利用者 GET /disability-support/expiries */
    listExpiries: () => tx.request<DisabilitySupportExpiry[]>("GET", "/disability-support/expiries"),
    /** 証・区分・支給決定・負担上限・記入欄を 1 度に読む GET /disability-support/clients/:client_id */
    get: (clientId: string, params?: GetDisabilitySupportParams) =>
      tx.request<DisabilitySupport>("GET", `/disability-support/clients/${pathParam(clientId, "clientId")}${buildQueryString(params)}`),
    /** 受給者証 */
    certificates: {
      /** 受給者証を登録する POST /disability-support/clients/:client_id/certificates */
      create: (clientId: string, input: CreateDisabilitySupportCertificateInput) =>
        tx.request<DisabilitySupportCertificate>("POST", `/disability-support/clients/${pathParam(clientId, "clientId")}/certificates`, input),
      /** 受給者証を訂正する（部分更新）PATCH /disability-support/clients/:client_id/certificates/:id */
      update: (clientId: string, id: string, input: UpdateDisabilitySupportCertificateInput) =>
        tx.request<DisabilitySupportCertificate>("PATCH", `/disability-support/clients/${pathParam(clientId, "clientId")}/certificates/${pathParam(id, "id")}`, input),
      /** 受給者証を削除する（論理削除）DELETE /disability-support/clients/:client_id/certificates/:id */
      delete: (clientId: string, id: string) =>
        tx.request<null>("DELETE", `/disability-support/clients/${pathParam(clientId, "clientId")}/certificates/${pathParam(id, "id")}`),
    },
    /** 障害支援区分 */
    supportLevels: {
      /** 障害支援区分を登録する POST /disability-support/clients/:client_id/support-levels */
      create: (clientId: string, input: CreateDisabilitySupportLevelInput) =>
        tx.request<DisabilitySupportLevel>("POST", `/disability-support/clients/${pathParam(clientId, "clientId")}/support-levels`, input),
      /** 障害支援区分を訂正する（部分更新）PATCH /disability-support/clients/:client_id/support-levels/:id */
      update: (clientId: string, id: string, input: UpdateDisabilitySupportLevelInput) =>
        tx.request<DisabilitySupportLevel>("PATCH", `/disability-support/clients/${pathParam(clientId, "clientId")}/support-levels/${pathParam(id, "id")}`, input),
      /** 障害支援区分を削除する（論理削除）DELETE /disability-support/clients/:client_id/support-levels/:id */
      delete: (clientId: string, id: string) =>
        tx.request<null>("DELETE", `/disability-support/clients/${pathParam(clientId, "clientId")}/support-levels/${pathParam(id, "id")}`),
    },
    /** 支給決定 */
    serviceGrants: {
      /** 支給決定を登録する POST /disability-support/clients/:client_id/service-grants */
      create: (clientId: string, input: CreateDisabilityServiceGrantInput) =>
        tx.request<DisabilityServiceGrant>("POST", `/disability-support/clients/${pathParam(clientId, "clientId")}/service-grants`, input),
      /** 支給決定を訂正する（部分更新）PATCH /disability-support/clients/:client_id/service-grants/:id */
      update: (clientId: string, id: string, input: UpdateDisabilityServiceGrantInput) =>
        tx.request<DisabilityServiceGrant>("PATCH", `/disability-support/clients/${pathParam(clientId, "clientId")}/service-grants/${pathParam(id, "id")}`, input),
      /** 支給決定を削除する（論理削除）DELETE /disability-support/clients/:client_id/service-grants/:id */
      delete: (clientId: string, id: string) =>
        tx.request<null>("DELETE", `/disability-support/clients/${pathParam(clientId, "clientId")}/service-grants/${pathParam(id, "id")}`),
    },
    /** 負担上限月額 */
    copayLimits: {
      /** 負担上限月額を登録する POST /disability-support/clients/:client_id/copay-limits */
      create: (clientId: string, input: CreateDisabilityCopayLimitInput) =>
        tx.request<DisabilityCopayLimit>("POST", `/disability-support/clients/${pathParam(clientId, "clientId")}/copay-limits`, input),
      /** 負担上限月額を訂正する（部分更新）PATCH /disability-support/clients/:client_id/copay-limits/:id */
      update: (clientId: string, id: string, input: UpdateDisabilityCopayLimitInput) =>
        tx.request<DisabilityCopayLimit>("PATCH", `/disability-support/clients/${pathParam(clientId, "clientId")}/copay-limits/${pathParam(id, "id")}`, input),
      /** 負担上限月額を削除する（論理削除）DELETE /disability-support/clients/:client_id/copay-limits/:id */
      delete: (clientId: string, id: string) =>
        tx.request<null>("DELETE", `/disability-support/clients/${pathParam(clientId, "clientId")}/copay-limits/${pathParam(id, "id")}`),
    },
    /** 事業者記入欄 */
    providerEntries: {
      /** 事業者記入欄を登録する POST /disability-support/clients/:client_id/provider-entries */
      create: (clientId: string, input: CreateDisabilityProviderEntryInput) =>
        tx.request<DisabilityProviderEntry>("POST", `/disability-support/clients/${pathParam(clientId, "clientId")}/provider-entries`, input),
      /** 事業者記入欄を訂正する（部分更新）PATCH /disability-support/clients/:client_id/provider-entries/:id */
      update: (clientId: string, id: string, input: UpdateDisabilityProviderEntryInput) =>
        tx.request<DisabilityProviderEntry>("PATCH", `/disability-support/clients/${pathParam(clientId, "clientId")}/provider-entries/${pathParam(id, "id")}`, input),
      /** 事業者記入欄を削除する（論理削除）DELETE /disability-support/clients/:client_id/provider-entries/:id */
      delete: (clientId: string, id: string) =>
        tx.request<null>("DELETE", `/disability-support/clients/${pathParam(clientId, "clientId")}/provider-entries/${pathParam(id, "id")}`),
    },
  };
}
