
import type {
  AddFacilityServiceInput,
  AttachEstablishmentFilingFileInput,
  Company,
  CreateCompanyInput,
  CreateFacilityInput,
  CreateFacilityRoomInput,
  CreateFacilityVehicleInput,
  EstablishmentFilingFile,
  EstablishmentFilingFileDownload,
  EstablishmentFilings,
  Facility,
  FacilityRoom,
  FacilityRoomInput,
  FacilityServiceItemInput,
  FacilityServiceOperation,
  FacilityServices,
  FacilityVehicle,
  FacilityVehicleDrivers,
  FacilityVehicleInput,
  FacilityVehicleListItem,
  SaveEstablishmentFilingInput,
  SetFacilityServiceOperationInput,
  SetFacilityServicesInput,
  SetFacilityVehicleDriversInput,
  SetupFacilityInput,
  SetupFacilityResult,
  UpdateCompanyInput,
  UpdateFacilityInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createFacilityNamespace(tx: SdkTransport) {
  return {
    facilities: {
      /**
       * 事業所一覧。`within_caller_scope: true` で呼んだ人の事業所の範囲だけ・名前順（休止中も含む）。
       * `keep_facility_id` は範囲の外の事業所を 1 つ残す（今の発令先を選びに残すため）。
       */
      list: (params?: { within_caller_scope?: boolean; keep_facility_id?: string }) =>
        tx.request<Facility[]>("GET", `/facility/facilities${buildQueryString(params)}`),
      search: (query: string) =>
        tx.request<Facility[]>("GET", `/facility/facilities?q=${encodeURIComponent(query)}`),
      get: (id: string) => tx.request<Facility>("GET", `/facility/facilities/${pathParam(id, "id")}`),
      create: (input: CreateFacilityInput) => tx.request<Facility>("POST", "/facility/facilities", input),
      /** 事業所を段を追って作る（基本情報・設置の根拠・指定サービス・提供の体制を 1 回で・途中でやめた事業所は残らない）。断ったときは QaitoError.details に { step, index?, ref? }（SetupFacilityFailureDetails） */
      setup: (input: SetupFacilityInput) =>
        tx.request<SetupFacilityResult>("POST", "/facility/facilities/setup", input),
      update: (id: string, input: UpdateFacilityInput) =>
        tx.request<Facility>("PATCH", `/facility/facilities/${pathParam(id, "id")}`, input),
      delete: (id: string) => tx.request<void>("DELETE", `/facility/facilities/${pathParam(id, "id")}`),
    },
    services: {
      /** 事業所の指定サービスの一覧と拠点の区分（主の行が先頭） */
      list: (id: string) =>
        tx.request<FacilityServices>("GET", `/facility/facilities/${pathParam(id, "id")}/services`),
      /** 事業所の指定サービスを渡した一覧に置き換える（id のある行は直す・無い行は足す・載せない行は外す） */
      set: (id: string, input: SetFacilityServicesInput) =>
        tx.request<FacilityServices>("PUT", `/facility/facilities/${pathParam(id, "id")}/services`, input),
      /** 指定サービスを 1 件足す（今の一覧に重ねる・種別に要る設置の根拠が無いと断る） */
      add: (id: string, input: AddFacilityServiceInput) =>
        tx.request<FacilityServices>("POST", `/facility/facilities/${pathParam(id, "id")}/services`, input),
      /** 指定サービスを 1 件直す（区分と種別は変えられない） */
      update: (id: string, serviceId: string, input: FacilityServiceItemInput) =>
        tx.request<FacilityServices>("PUT", `/facility/facilities/${pathParam(id, "id")}/services/${pathParam(serviceId, "serviceId")}`, input),
      /** 指定サービスを 1 件外す（論理削除・主は 2 件以上残るなら外せない・残りが 1 件ならそれが主） */
      remove: (id: string, serviceId: string) =>
        tx.request<FacilityServices>("DELETE", `/facility/facilities/${pathParam(id, "id")}/services/${pathParam(serviceId, "serviceId")}`),
      /** 指定サービス 1 つの提供の体制（提供単位と時間帯・営業日・通常の事業の実施地域） */
      getOperation: (id: string) =>
        tx.request<FacilityServiceOperation>("GET", `/facility/facility-services/${pathParam(id, "id")}/operation`),
      /** 指定サービス 1 つの提供の体制を渡した一覧に置き換える（3 つとも） */
      setOperation: (id: string, input: SetFacilityServiceOperationInput) =>
        tx.request<FacilityServiceOperation>("PUT", `/facility/facility-services/${pathParam(id, "id")}/operation`, input),
    },
    establishmentFilings: {
      /** 事業所の設置の根拠の一覧（制度・種類・届出日・つながる指定サービス） */
      list: (id: string) =>
        tx.request<EstablishmentFilings>("GET", `/facility/facilities/${pathParam(id, "id")}/establishment-filings`),
      /** 設置の根拠を 1 件登録する（①制度 → ②その制度の種類） */
      create: (id: string, input: SaveEstablishmentFilingInput) =>
        tx.request<EstablishmentFilings>("POST", `/facility/facilities/${pathParam(id, "id")}/establishment-filings`, input),
      /** 設置の根拠を直す（全項目の上書き。つながる指定サービスには触らない） */
      update: (id: string, filingId: string, input: SaveEstablishmentFilingInput) =>
        tx.request<EstablishmentFilings>("PUT", `/facility/facilities/${pathParam(id, "id")}/establishment-filings/${pathParam(filingId, "filingId")}`, input),
      /** 設置の根拠を外す（論理削除） */
      delete: (id: string, filingId: string) =>
        tx.request<EstablishmentFilings>("DELETE", `/facility/facilities/${pathParam(id, "id")}/establishment-filings/${pathParam(filingId, "filingId")}`),
    },
    establishmentFilingFiles: {
      /** 設置の根拠 1 件の証跡のファイル（消していないもの） */
      list: (id: string, filingId: string) =>
        tx.request<EstablishmentFilingFile[]>("GET", `/facility/facilities/${pathParam(id, "id")}/establishment-filings/${pathParam(filingId, "filingId")}/files`),
      /** 証跡を足す（ファイルは先に staging の用途 establishment_filing_evidence へ置く） */
      attach: (id: string, filingId: string, input: AttachEstablishmentFilingFileInput) =>
        tx.request<EstablishmentFilingFile>("POST", `/facility/facilities/${pathParam(id, "id")}/establishment-filings/${pathParam(filingId, "filingId")}/files`, input),
      /** 証跡を開く短期（5 分）の URL */
      download: (id: string, fileId: string) =>
        tx.request<EstablishmentFilingFileDownload>("GET", `/facility/facilities/${pathParam(id, "id")}/establishment-filing-files/${pathParam(fileId, "fileId")}/download`),
      /** 証跡を消す（論理削除） */
      remove: (id: string, fileId: string) =>
        tx.request<{ id: string }>("DELETE", `/facility/facilities/${pathParam(id, "id")}/establishment-filing-files/${pathParam(fileId, "fileId")}`),
    },
    vehicles: {
      /** GET /facility/vehicles — 車両の一覧（担当運転者の氏名つき） */
      list: (params?: { facility_id?: string }) =>
        tx.request<FacilityVehicleListItem[]>("GET", `/facility/vehicles${buildQueryString(params)}`),
      /** POST /facility/vehicles — 車両の登録 */
      create: (input: CreateFacilityVehicleInput) =>
        tx.request<FacilityVehicle>("POST", "/facility/vehicles", input),
      /** PUT /facility/vehicles/:id — 車両の更新（全項目を書き換える。担当運転者だけは省略 = 変えない） */
      update: (id: string, input: FacilityVehicleInput) =>
        tx.request<FacilityVehicle>("PUT", `/facility/vehicles/${pathParam(id, "id")}`, input),
      /** DELETE /facility/vehicles/:id — 車両の削除（論理削除） */
      delete: (id: string) => tx.request<null>("DELETE", `/facility/vehicles/${pathParam(id, "id")}`),
      /** GET /facility/vehicles/:id/drivers — 車両を運転する職員の一覧 */
      listDrivers: (id: string) =>
        tx.request<FacilityVehicleDrivers>("GET", `/facility/vehicles/${pathParam(id, "id")}/drivers`),
      /** PUT /facility/vehicles/:id/drivers — 車両を運転する職員を設定する（一覧に置き換える） */
      setDrivers: (id: string, input: SetFacilityVehicleDriversInput) =>
        tx.request<FacilityVehicleDrivers>("PUT", `/facility/vehicles/${pathParam(id, "id")}/drivers`, input),
    },
    rooms: {
      /** GET /facility/rooms — 会議室の一覧（並び順・名前の順） */
      list: (params?: { facility_id?: string }) =>
        tx.request<FacilityRoom[]>("GET", `/facility/rooms${buildQueryString(params)}`),
      /** POST /facility/rooms — 会議室の登録 */
      create: (input: CreateFacilityRoomInput) => tx.request<FacilityRoom>("POST", "/facility/rooms", input),
      /** PUT /facility/rooms/:id — 会議室の更新（全項目を書き換える） */
      update: (id: string, input: FacilityRoomInput) =>
        tx.request<FacilityRoom>("PUT", `/facility/rooms/${pathParam(id, "id")}`, input),
      /** DELETE /facility/rooms/:id — 会議室の削除（論理削除） */
      delete: (id: string) => tx.request<null>("DELETE", `/facility/rooms/${pathParam(id, "id")}`),
    },
  };
}

export function createCompanyNamespace(tx: SdkTransport) {
  return {
    list: (params?: { q?: string }) => {
      const qs = new URLSearchParams();
      if (params?.q) qs.set("q", params.q);
      const q = qs.toString();
      return tx.request<Company[]>("GET", `/facility/companies${q ? `?${q}` : ""}`);
    },
    get: (id: string) => tx.request<Company>("GET", `/facility/companies/${pathParam(id, "id")}`),
    create: (input: CreateCompanyInput) => tx.request<Company>("POST", "/facility/companies", input),
    update: (id: string, input: UpdateCompanyInput) =>
      tx.request<Company>("PATCH", `/facility/companies/${pathParam(id, "id")}`, input),
    delete: (id: string) => tx.request<void>("DELETE", `/facility/companies/${pathParam(id, "id")}`),
  };
}
