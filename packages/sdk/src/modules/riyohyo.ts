
import type {
  AnalyzeReturnedProvisionSheetInput,
  AttachCareplanLinkServiceOfficeFacilityInput,
  CareplanLinkServiceOffice,
  ComputeRiyohyoBeppyoInput,
  CreateCareplanLinkServiceOfficeInput,
  CreateRiyohyoMonthInput,
  DraftRiyohyoMonthInput,
  DraftRiyohyoMonthsInput,
  DraftRiyohyoMonthsResult,
  DraftedRiyohyoMonth,
  ImportRiyohyoActualsInput,
  ImportServiceOfficeFromNationalInput,
  ListCareplanLinkServiceOfficesQuery,
  ListRiyohyoMonthsQuery,
  NationalServiceOffice,
  RecordRiyohyoDeliveryInput,
  RegisterCareplanLinkFacilityServiceOfficeInput,
  ReturnedProvisionSheetDraft,
  RiyohyoActualImportResult,
  RiyohyoBeppyoComputation,
  RiyohyoDelivery,
  RiyohyoLinkage,
  RiyohyoLinkageQuery,
  RiyohyoMonth,
  RiyohyoMonthBoard,
  RiyohyoMonthBoardQuery,
  RiyohyoMonthDetail,
  RiyohyoMonthOpInput,
  RiyohyoPlannedDays,
  RiyohyoPlannedDaysQuery,
  SaveRiyohyoMonthGridInput,
  SavedRiyohyoMonthGrid,
  SearchNationalServiceOfficesQuery,
  UpdateRiyohyoMonthInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createRiyohyoNamespace(tx: SdkTransport) {
  return {
    months: {
      /** GET /care-plan/riyohyo/months — サービス利用票（月次）の一覧（clientId・status・targetMonth・offset） */
      list: (params?: ListRiyohyoMonthsQuery) =>
        tx.request<RiyohyoMonth[]>("GET", `/care-plan/riyohyo/months${buildQueryString(params)}`),
      /** GET /care-plan/riyohyo/months/:id — 利用票 1 件（明細・日ごとの回数・別表つき） */
      get: (monthId: string) =>
        tx.request<RiyohyoMonthDetail>("GET", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}`),
      /** POST /care-plan/riyohyo/months — 月ヘッダを作成（下書き） */
      create: (input: CreateRiyohyoMonthInput) =>
        tx.request<RiyohyoMonth>("POST", "/care-plan/riyohyo/months", input),
      /** PATCH /care-plan/riyohyo/months/:id — 月ヘッダを更新（下書きのときだけ・送った項目だけ） */
      update: (monthId: string, input: UpdateRiyohyoMonthInput) =>
        tx.request<RiyohyoMonth>("PATCH", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}`, input),
      /** DELETE /care-plan/riyohyo/months/:id — 下書きの利用票を論理削除 */
      delete: (monthId: string) =>
        tx.request<null>("DELETE", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}`),
      /** POST /care-plan/riyohyo/months/:id/deliver — 交付 */
      deliver: (monthId: string, input?: RiyohyoMonthOpInput) =>
        tx.request<RiyohyoMonth>("POST", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/deliver`, input),
      /** POST /care-plan/riyohyo/months/:id/record-actuals — 実績の受領 */
      recordActuals: (monthId: string, input?: RiyohyoMonthOpInput) =>
        tx.request<RiyohyoMonth>("POST", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/record-actuals`, input),
      /** POST /care-plan/riyohyo/months/:id/fix — 締め */
      fix: (monthId: string, input?: RiyohyoMonthOpInput) =>
        tx.request<RiyohyoMonth>("POST", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/fix`, input),
      /** POST /care-plan/riyohyo/months/:id/redeliver — 再交付 */
      redeliver: (monthId: string, input?: RiyohyoMonthOpInput) =>
        tx.request<RiyohyoMonth>("POST", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/redeliver`, input),
      /** POST /care-plan/riyohyo/months/:id/reopen — 開き直し（承認した職員の ID が要る） */
      reopen: (monthId: string, input?: RiyohyoMonthOpInput) =>
        tx.request<RiyohyoMonth>("POST", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/reopen`, input),
      saveGrid: (monthId: string, input: SaveRiyohyoMonthGridInput) =>
        tx.request<SavedRiyohyoMonthGrid>("PUT", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/grid`, input),
      deliveries: {
        list: (monthId: string) =>
          tx.request<RiyohyoDelivery[]>("GET", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/deliveries`),
        create: (monthId: string, input: RecordRiyohyoDeliveryInput) =>
          tx.request<{ id: string }>("POST", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/deliveries`, input),
      },
      actuals: {
        import: (monthId: string, input: ImportRiyohyoActualsInput) =>
          tx.request<RiyohyoActualImportResult>("POST", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/actuals/import`, input),
      },
      analyzeReturnedSheet: (monthId: string, input: AnalyzeReturnedProvisionSheetInput) =>
        tx.request<ReturnedProvisionSheetDraft>("POST", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/returned-sheet/analyze`, input),
      computeBeppyo: (monthId: string, input?: ComputeRiyohyoBeppyoInput) =>
        tx.request<RiyohyoBeppyoComputation>("POST", `/care-plan/riyohyo/months/${pathParam(monthId, "monthId")}/beppyo/compute`, input),
    },
    board: (params: RiyohyoMonthBoardQuery) =>
      tx.request<RiyohyoMonthBoard>("GET", `/care-plan/riyohyo/board${buildQueryString(params)}`),
    print: (params: { targetMonth: string; kind: "riyohyo" | "riyohyo_beppyo" | "provision"; careManagerId?: string; facilityId?: string; clientId?: string }): Promise<Blob> =>
      tx.requestBlob("GET", `/care-plan/riyohyo/print${buildQueryString(params)}`),
    linkage: (params: RiyohyoLinkageQuery) =>
      tx.request<RiyohyoLinkage>("GET", `/care-plan/riyohyo/linkage${buildQueryString(params)}`),
    /** GET /care-plan/riyohyo/planned-days — 事業所の、提供票の予定の日（利用者ごと） */
    plannedDays: (params: RiyohyoPlannedDaysQuery) =>
      tx.request<RiyohyoPlannedDays>("GET", `/care-plan/riyohyo/planned-days${buildQueryString(params)}`),
    drafts: {
      create: (input: DraftRiyohyoMonthInput) =>
        tx.request<DraftedRiyohyoMonth>("POST", "/care-plan/riyohyo/drafts", input),
      bulk: (input: DraftRiyohyoMonthsInput) =>
        tx.request<DraftRiyohyoMonthsResult>("POST", "/care-plan/riyohyo/drafts/bulk", input),
    },
    serviceOffices: {
      /** GET /careplan-link/service-offices — 第6/7表に載せるサービス提供事業所の名簿（facilityId・officeNumber・unlinked で絞り込み） */
      list: (params?: ListCareplanLinkServiceOfficesQuery) =>
        tx.request<CareplanLinkServiceOffice[]>("GET", `/careplan-link/service-offices${buildQueryString(params)}`),
      /** POST /careplan-link/service-offices — サービス提供事業所の登録（同じ番号 + 枝番は 409） */
      create: (input: CreateCareplanLinkServiceOfficeInput) =>
        tx.request<CareplanLinkServiceOffice>("POST", "/careplan-link/service-offices", input),
      /** POST /careplan-link/service-offices/register-facility — 自社の事業所を台帳の事業所番号と名前で名簿に登録する（番号が無ければ 422・同じ番号 + 枝番は 409） */
      registerFacility: (input: RegisterCareplanLinkFacilityServiceOfficeInput) =>
        tx.request<CareplanLinkServiceOffice>("POST", "/careplan-link/service-offices/register-facility", input),
      /** POST /careplan-link/service-offices/:id/facility — 他社として入っている名簿の行を自社の事業所に結ぶ（結ばれている行は 409） */
      attachFacility: (serviceOfficeId: string, input: AttachCareplanLinkServiceOfficeFacilityInput) =>
        tx.request<CareplanLinkServiceOffice>("POST", `/careplan-link/service-offices/${pathParam(serviceOfficeId, "serviceOfficeId")}/facility`, input),
      searchNational: (params: SearchNationalServiceOfficesQuery) =>
        tx.request<NationalServiceOffice[]>("GET", `/careplan-link/service-offices/national${buildQueryString(params)}`),
      importNational: (input: ImportServiceOfficeFromNationalInput) =>
        tx.request<{ office: CareplanLinkServiceOffice; created: boolean }>("POST", "/careplan-link/service-offices/import-national", input),
    },
  };
}
