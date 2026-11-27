
import type {
  CareplanLinkActualsGroupLink,
  CareplanLinkActualsImportResult,
  CareplanLinkExportResult,
  CareplanLinkFile,
  CareplanLinkPendingActualsGroup,
  CareplanLinkReceivedPlanImportResult,
  CareplanLinkYoboExportResult,
  DownloadCareplanLinkSetQuery,
  ExportCareplanLinkRiyohyoSetInput,
  ExportCareplanLinkYoboSetInput,
  ImportCareplanLinkActualsInput,
  LinkCareplanLinkActualsGroupInput,
  LinkReceivedPlanRowInput,
  ListCareplanLinkFilesQuery,
  PendingReceivedPlanRow,
  ReceivedPlanLinkSummary,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createCareplanLinkNamespace(tx: SdkTransport) {
  return {
    files: {
      /** GET /careplan-link/files — 連携ファイル一覧 */
      list: (params?: ListCareplanLinkFilesQuery) =>
        tx.request<CareplanLinkFile[]>("GET", `/careplan-link/files${buildQueryString(params)}`),
      /** GET /careplan-link/files/:id */
      get: (id: string) => tx.request<CareplanLinkFile>("GET", `/careplan-link/files/${pathParam(id, "id")}`),
      /** POST /careplan-link/files/:id/link — 受けた計画書（UP1KYO〜UP3KYO + UPHOSOKU）の行を利用者に当てて、当たった行を利用者のケアプランにする */
      link: (id: string) =>
        tx.request<ReceivedPlanLinkSummary>("POST", `/careplan-link/files/${pathParam(id, "id")}/link`, {}),
      /** POST /careplan-link/files/:id/rows/:rowNo/link — 結び付け待ちの行を選んだ利用者に結び付ける */
      linkRow: (id: string, rowNo: number, input: LinkReceivedPlanRowInput) =>
        tx.request<ReceivedPlanLinkSummary & { planId: string }>("POST", `/careplan-link/files/${pathParam(id, "id")}/rows/${pathParam(rowNo, "rowNo")}/link`, input),
    },
    receivedPlans: {
      import: (input: ImportCareplanLinkActualsInput) =>
        tx.request<CareplanLinkReceivedPlanImportResult>("POST", "/careplan-link/plans/import", input),
      /** GET /careplan-link/plans/pending — 結び付け待ちの行（被保険者番号は下 4 桁だけ） */
      pending: () => tx.request<PendingReceivedPlanRow[]>("GET", "/careplan-link/plans/pending"),
    },
    export: (input: ExportCareplanLinkRiyohyoSetInput) =>
      tx.request<CareplanLinkExportResult>("POST", "/careplan-link/export", input),
    /** POST /careplan-link/export/yobo — 予防の様式 1 人分（UPKIHON + 別表・UPYOBO + 別表）を連携の CSV で出す（便 3）。zip は sets.download */
    exportYobo: (input: ExportCareplanLinkYoboSetInput) =>
      tx.request<CareplanLinkYoboExportResult>("POST", "/careplan-link/export/yobo", input),
    sets: {
      /** GET /careplan-link/export/sets/:setKey — 出した組を MS932 の原本のまま zip で取り出す */
      download: (setKey: string, params: DownloadCareplanLinkSetQuery): Promise<Blob> =>
        tx.requestBlob("GET", `/careplan-link/export/sets/${pathParam(setKey, "setKey")}${buildQueryString(params)}`),
    },
    import: (input: ImportCareplanLinkActualsInput) =>
      tx.request<CareplanLinkActualsImportResult>("POST", "/careplan-link/import", input),
    actuals: {
      /** GET /careplan-link/import/pending — 結び付け待ちの実績のまとまり（被保険者番号は下 4 桁だけ） */
      pending: () => tx.request<CareplanLinkPendingActualsGroup[]>("GET", "/careplan-link/import/pending"),
      /** POST /careplan-link/import/:fileId/groups/:groupNo/link — 結び付け待ちのまとまりを選んだ利用票の月に入れる */
      linkGroup: (fileId: string, groupNo: number, input: LinkCareplanLinkActualsGroupInput) =>
        tx.request<{ link: CareplanLinkActualsGroupLink }>("POST", `/careplan-link/import/${pathParam(fileId, "fileId")}/groups/${pathParam(groupNo, "groupNo")}/link`, input),
    },
  };
}
