
import type {
  EefulFacilityMaster,
  EefulMasterSearchParams,
  ListNationalDiseaseModifiersParams,
  ListNationalDiseasesParams,
  ListNationalInstitutionsParams,
  ListNationalMedicationsParams,
  ListRegulatoryParams,
  NationalDisease,
  NationalDiseaseModifier,
  NationalInstitution,
  NationalMedication,
  RegulatoryAdditionGroup,
  RegulatoryAdditionTable,
  RegulatoryAdditionTableParams,
  RegulatoryBaselineProcess,
  RegulatoryEstablishmentBase,
  RegulatoryOccupation,
  RegulatoryOccupationQualification,
  RegulatoryOperationItem,
  RegulatoryProcess,
  RegulatoryQualification,
  RegulatoryRequirement,
  RegulatoryServiceType,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

/**
 * 全国マスタ（全国の医療機関・全国事業所マスタとその補正）。
 */
export function createReferenceNamespace(tx: SdkTransport) {
  return {
    /** 全国の医療機関（厚労省の共有データ） */
    nationalInstitutions: {
      /** 全国の医療機関の検索（q で名称・住所・医療機関コードの部分一致・prefecture で都道府県・offset でページ送り）GET /reference/national-institutions */
      list: (params?: ListNationalInstitutionsParams) =>
        tx.request<NationalInstitution[]>("GET", `/reference/national-institutions${buildQueryString(params)}`),
      /** 全国の医療機関 1 件 GET /reference/national-institutions/:id */
      get: (id: string) =>
        tx.request<NationalInstitution>("GET", `/reference/national-institutions/${pathParam(id, "id")}`),
    },
    /** 全国の医薬品マスター（厚労省・保険で使う医療用の薬） */
    nationalMedications: {
      /** 全国の医薬品マスターの検索（q は必須・名称・フリガナ・一般名の部分一致。有効な版だけ）GET /reference/national-medications */
      list: (params: ListNationalMedicationsParams) =>
        tx.request<NationalMedication[]>("GET", `/reference/national-medications${buildQueryString(params)}`),
    },
    /** 全国の傷病名マスター（支払基金・傷病名コードと ICD-10） */
    nationalDiseases: {
      /** 全国の傷病名マスターの検索（q は必須・名称・カナ・傷病名コード・ICD-10。有効な版だけ・廃止済みは出ない）GET /reference/national-diseases */
      list: (params: ListNationalDiseasesParams) =>
        tx.request<NationalDisease[]>("GET", `/reference/national-diseases${buildQueryString(params)}`),
    },
    /** 全国の修飾語マスター（支払基金・疑い・末期・右など傷病名に付ける語） */
    nationalDiseaseModifiers: {
      /** 全国の修飾語マスターの検索（q は省略可・position で前に付く／後ろに付くを絞る）GET /reference/national-disease-modifiers */
      list: (params?: ListNationalDiseaseModifiersParams) =>
        tx.request<NationalDiseaseModifier[]>("GET", `/reference/national-disease-modifiers${buildQueryString(params)}`),
    },
    /** 全国事業所マスタ（EEFUL ミラー） */
    eefulFacilities: {
      /** 全国事業所マスタの検索。絞り込み条件を 1 つ以上指定すること（未指定は 400）。最大 50 件 GET /reference/eeful-facilities/search */
      search: (params: EefulMasterSearchParams) =>
        tx.request<EefulFacilityMaster[]>("GET", `/reference/eeful-facilities/search${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: サービス種類（読むだけ） */
    regulatoryServiceTypes: {
      /** 制度の固定マスタ: サービス種類の一覧 GET /reference/regulatory/service-types */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryServiceType[]>("GET", `/reference/regulatory/service-types${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 加算と減算（読むだけ） */
    regulatoryAdditionGroups: {
      /** 制度の固定マスタ: 加算と減算の一覧 GET /reference/regulatory/addition-groups */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryAdditionGroup[]>("GET", `/reference/regulatory/addition-groups${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 工程（読むだけ） */
    regulatoryProcesses: {
      /** 制度の固定マスタ: 工程の一覧 GET /reference/regulatory/processes */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryProcess[]>("GET", `/reference/regulatory/processes${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 加算の要件（読むだけ） */
    regulatoryRequirements: {
      /** 制度の固定マスタ: 加算の要件の一覧 GET /reference/regulatory/requirements */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryRequirement[]>("GET", `/reference/regulatory/requirements${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 外せない工程（読むだけ） */
    regulatoryBaselineProcesses: {
      /** 制度の固定マスタ: 外せない工程の一覧 GET /reference/regulatory/baseline-processes */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryBaselineProcess[]>("GET", `/reference/regulatory/baseline-processes${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 職種（読むだけ） */
    regulatoryOccupations: {
      /** 制度の固定マスタ: 職種の一覧 GET /reference/regulatory/occupations */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryOccupation[]>("GET", `/reference/regulatory/occupations${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 資格（読むだけ） */
    regulatoryQualifications: {
      /** 制度の固定マスタ: 資格の一覧 GET /reference/regulatory/qualifications */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryQualification[]>("GET", `/reference/regulatory/qualifications${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 職種 × 資格（読むだけ） */
    regulatoryOccupationQualifications: {
      /** 制度の固定マスタ: 職種 × 資格の一覧 GET /reference/regulatory/occupation-qualifications */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryOccupationQualification[]>("GET", `/reference/regulatory/occupation-qualifications${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 設置の根拠（読むだけ） */
    regulatoryEstablishmentBases: {
      /** 制度の固定マスタ: 設置の根拠の一覧 GET /reference/regulatory/establishment-bases */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryEstablishmentBase[]>("GET", `/reference/regulatory/establishment-bases${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 提供の体制の設定項目（読むだけ） */
    regulatoryOperationItems: {
      /** 制度の固定マスタ: 提供の体制の設定項目の一覧 GET /reference/regulatory/operation-items */
      list: (params?: ListRegulatoryParams) =>
        tx.request<RegulatoryOperationItem[]>("GET", `/reference/regulatory/operation-items${buildQueryString(params)}`),
    },
    /** 制度の固定マスタ: 加算 × 要件の表（読むだけ） */
    regulatoryAdditionTable: {
      /** 制度の固定マスタ: 加算 × 要件の表（種別 × 月）GET /reference/regulatory/addition-table */
      get: (params: RegulatoryAdditionTableParams) =>
        tx.request<RegulatoryAdditionTable>("GET", `/reference/regulatory/addition-table${buildQueryString(params)}`),
    },
  };
}
