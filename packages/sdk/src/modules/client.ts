
import type {
  AddClientMembershipInput,
  AddressExceptionRegistration,
  ApplyInsuranceCardInput,
  AssignClientsFacilityInput,
  AssignClientsFacilityResult,
  AttendanceUpdateInput,
  BulkAttendanceRowInput,
  BulkRowsInput,
  BulkWriteSummary,
  BurdenLimitCertificate,
  CareCertification,
  Client,
  ClientCertificateListQuery,
  ClientCertificateSummary,
  ClientDietary,
  ClientDocument,
  ClientEnvelopeAddressees,
  ClientFacilityTabSources,
  ClientFamily,
  ClientHandoverDigest,
  ClientHandoverQuery,
  ClientMedical,
  ClientMedicationSchedule,
  ClientMembership,
  ClientMembershipCandidate,
  ClientOcrAnalyzeInput,
  ClientOcrInput,
  ClientOcrResult,
  ClientPersonality,
  ClientProcessSetting,
  ClientProcessSettingsQuery,
  ClientRelationship,
  ClientSchedule,
  ClientSensitive,
  ClientsWithoutCareManager,
  CopayCertificate,
  CreateAddressExceptionRegistrationInput,
  CreateBurdenLimitCertificateInput,
  CreateCareCertificationInput,
  CreateClientDocumentInput,
  CreateClientFamilyInput,
  CreateClientInput,
  CreateClientMedicalInput,
  CreateClientMedicationScheduleInput,
  CreateClientScheduleInput,
  CreateCopayCertificateInput,
  CreateInsuranceRegistrationInput,
  CreateIryoClientConditionInput,
  CreateIryoHokenRegistrationInput,
  CreateIryoLimitCertificateInput,
  CreateKohiCertificateInput,
  CreateOtherStationUsageInput,
  CreateRelationshipInput,
  CurrentInsuranceQuery,
  CurrentInsuranceRegistration,
  CustomerActualTimelineEvent,
  CustomerActualTimelineQuery,
  CustomerActualTrend,
  CustomerActualTrendQuery,
  CustomerCareRecordEvent,
  CustomerCareRecordsQuery,
  CustomerCareTrend,
  CustomerCertificationAlert,
  CustomerClient,
  CustomerClientOverview,
  CustomerContractClient,
  CustomerFacilityQuery,
  CustomerMonitoringList,
  CustomerTimelineEvent,
  EndClientMembershipInput,
  FindClientsForMembershipInput,
  GenerateMonthlyScheduleInput,
  GenerateMonthlyScheduleResult,
  ImportJob,
  InsuranceRegistration,
  IntakeCommitResult,
  IntakeOverlapResolution,
  IntakeTemplateResult,
  IntakeUploadPreview,
  IryoClientCondition,
  IryoHokenRegistration,
  IryoLimitCertificate,
  KohiCertificate,
  ListClientSchedulesQuery,
  ListImportJobsQuery,
  ListRecentClientsQuery,
  ListUnassignedFacilityClientsQuery,
  MyCareClients,
  OtherStationUsage,
  RecentClient,
  RecordClientDeathInput,
  SaveClientDocumentOcrResultInput,
  SaveClientFacePhotoInput,
  SetClientProcessExclusionInput,
  SetClientProcessSettingsInput,
  UnassignedFacilityClient,
  UpdateAddressExceptionRegistrationInput,
  UpdateBurdenLimitCertificateInput,
  UpdateCareCertificationInput,
  UpdateClientFamilyInput,
  UpdateClientInput,
  UpdateClientMedicalInput,
  UpdateClientMedicationScheduleInput,
  UpdateClientScheduleInput,
  UpdateCopayCertificateInput,
  UpdateInsuranceRegistrationInput,
  UpdateIryoClientConditionInput,
  UpdateIryoHokenRegistrationInput,
  UpdateIryoLimitCertificateInput,
  UpdateKohiCertificateInput,
  UpdateOtherStationUsageInput,
  UpdatePersonalityInput,
  UploadUrlResult,
  UpsertClientDietaryInput,
  UpsertClientSensitiveInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString, toApiCamel } from "../serialize.js";
import { jstToday } from "@qaito/schemas/jst";
import type { SdkTransport } from "../transport.js";

export function createClientNamespace(tx: SdkTransport) {
  return {
    death: {
      delete: (clientId: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/death`),
      record: (clientId: string, input: RecordClientDeathInput) =>
        tx.request<void>("PUT", `/client/clients/${pathParam(clientId, "clientId")}/death`, input),
    },
    facePhoto: {
      /** PUT /client/clients/:client_id/face-photo — 顔写真（アイコン）を差し替える。`stagedId` は staging（用途 `client_face_photo`）に置いた画像・null で外す。client:write */
      save: (clientId: string, input: SaveClientFacePhotoInput) =>
        tx.request<void>("PUT", `/client/clients/${pathParam(clientId, "clientId")}/face-photo`, input),
    },
    clients: {
      /** GET /client/clients/:id/envelope-addressees — 封筒の宛先と差出人（主治医・担当ケアマネ・所属の事業所の住所） */
      envelopeAddressees: (id: string) =>
        tx.request<ClientEnvelopeAddressees>("GET", `/client/clients/${pathParam(id, "id")}/envelope-addressees`),
      list: () => tx.request<Client[]>("GET", "/client/clients"),
      search: (query: string) =>
        tx.request<Client[]>("GET", `/client/clients?q=${encodeURIComponent(query)}`),
      recent: (params?: ListRecentClientsQuery) =>
        tx.request<RecentClient[]>("GET", `/client/clients/recent${buildQueryString(params)}`),
      mine: () => tx.request<MyCareClients>("GET", "/client/clients/mine"),
      /** GET /client/clients/without-care-manager — 担当ケアマネが決まっていない居宅の利用者の数（事業所ごとの件数だけ・個人の CoCo） */
      withoutCareManager: () =>
        tx.request<ClientsWithoutCareManager>("GET", "/client/clients/without-care-manager"),
      unassignedFacility: (params?: ListUnassignedFacilityClientsQuery) =>
        tx.request<UnassignedFacilityClient[]>("GET", `/client/clients/unassigned-facility${buildQueryString(params)}`),
      assignFacility: (input: AssignClientsFacilityInput) =>
        tx.request<AssignClientsFacilityResult>("POST", "/client/clients/unassigned-facility/assign", input),
      /** GET /client/clients/:id/memberships — 利用者の事業所の所属（今と過去・行ごとに終えられない理由・サービス種類コード。current = 今だけ・in_scope = 自分の事業所の範囲だけ） */
      memberships: (id: string, query?: { current?: boolean; in_scope?: boolean }) =>
        tx.request<ClientMembership[]>("GET", `/client/clients/${pathParam(id, "id")}/memberships${buildQueryString(query)}`),
      /** GET /client/clients/:id/facility-tab-sources — 顧客管理の利用者の画面の事業所のタブの材料（今の所属のうち自分の範囲のもの + 事業所の印の無い評価が在るか） */
      facilityTabSources: (id: string) =>
        tx.request<ClientFacilityTabSources>("GET", `/client/clients/${pathParam(id, "id")}/facility-tab-sources`),
      /** POST /client/clients/:id/memberships — 所属を足す（足す先は書く人の範囲） */
      addMembership: (id: string, input: AddClientMembershipInput) =>
        tx.request<ClientMembership>("POST", `/client/clients/${pathParam(id, "id")}/memberships`, input),
      /** POST /client/clients/memberships/:membership_id/end — 所属を終える（消さない・最後の所属は管理者だけ） */
      endMembership: (membership_id: string, input: EndClientMembershipInput) =>
        tx.request<ClientMembership>("POST", `/client/clients/memberships/${pathParam(membership_id, "membership_id")}/end`, input),
      /** POST /client/clients/membership-search — 被保険者番号 + 生年月日の完全一致で所属させる利用者を探す（1 人に決まったときだけ） */
      membershipSearch: (input: FindClientsForMembershipInput) =>
        tx.request<ClientMembershipCandidate[]>("POST", "/client/clients/membership-search", input),
      get: (id: string) => tx.request<Client>("GET", `/client/clients/${pathParam(id, "id")}`),
      create: (input: CreateClientInput) =>
        tx.request<Client>("POST", "/client/clients", toApiCamel(input as Record<string, unknown>)),
      update: (id: string, input: UpdateClientInput) =>
        tx.request<Client>("PATCH", `/client/clients/${pathParam(id, "id")}`, toApiCamel(input as Record<string, unknown>)),
      applyInsuranceCard: (id: string, input: ApplyInsuranceCardInput) =>
        tx.request<Client>("POST", `/client/clients/${pathParam(id, "id")}/insurance-card`, toApiCamel(input as Record<string, unknown>)),
      delete: (id: string) => tx.request<void>("DELETE", `/client/clients/${pathParam(id, "id")}`),
      ocr: (clientId: string, input: ClientOcrInput) =>
        tx.request<ClientOcrResult>("POST", `/client/clients/${pathParam(clientId, "clientId")}/ocr`, input),
      personality: {
        get: (clientId: string) =>
          tx.request<ClientPersonality | null>("GET", `/client/clients/${pathParam(clientId, "clientId")}/personality`),
        update: (clientId: string, data: UpdatePersonalityInput) =>
          tx.request<ClientPersonality>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/personality`, data),
      },
      relationships: {
        list: (clientId: string) =>
          tx.request<ClientRelationship[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/relationships`),
        create: (clientId: string, data: CreateRelationshipInput) =>
          tx.request<ClientRelationship>("POST", `/client/clients/${pathParam(clientId, "clientId")}/relationships`, data),
        delete: (clientId: string, relId: string) =>
          tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/relationships/${pathParam(relId, "relId")}`),
      },
    },
    clientFamily: {
      list: (clientId: string) =>
        tx.request<ClientFamily[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/family`),
      create: (clientId: string, input: CreateClientFamilyInput) =>
        tx.request<ClientFamily>("POST", `/client/clients/${pathParam(clientId, "clientId")}/family`, input),
      update: (clientId: string, id: string, input: UpdateClientFamilyInput) =>
        tx.request<ClientFamily>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/family/${pathParam(id, "id")}`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/family/${pathParam(id, "id")}`),
    },
    clientMedical: {
      list: (clientId: string) =>
        tx.request<ClientMedical[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/medical`),
      create: (clientId: string, input: CreateClientMedicalInput) =>
        tx.request<ClientMedical>("POST", `/client/clients/${pathParam(clientId, "clientId")}/medical`, input),
      update: (clientId: string, id: string, input: UpdateClientMedicalInput) =>
        tx.request<ClientMedical>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/medical/${pathParam(id, "id")}`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/medical/${pathParam(id, "id")}`),
    },
    clientDocuments: {
      list: (clientId: string) =>
        tx.request<ClientDocument[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/documents`),
      /** POST /client/clients/:client_id/documents/upload-url — 書類の presigned PUT URL（sha256 = ファイルの SHA-256 の base64。置き場は Object Lock なので、渡すと署名したヘッダーに入り、PUT には同じ値の x-amz-checksum-sha256 を付ける。無いと PUT が断られる） */
      getUploadUrl: (clientId: string, params: { file_name: string; content_type: string; document_type: string; size_bytes: number; sha256?: string }) =>
        tx.request<UploadUrlResult>("POST", `/client/clients/${pathParam(clientId, "clientId")}/documents/upload-url`, params),
      create: (clientId: string, input: CreateClientDocumentInput) =>
        tx.request<ClientDocument>("POST", `/client/clients/${pathParam(clientId, "clientId")}/documents`, input),
      /** PUT /client/clients/:client_id/documents/:id/ocr-result — OCR の読み取り結果を書類に保存 */
      saveOcrResult: (clientId: string, id: string, input: SaveClientDocumentOcrResultInput) =>
        tx.request<void>("PUT", `/client/clients/${pathParam(clientId, "clientId")}/documents/${pathParam(id, "id")}/ocr-result`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/documents/${pathParam(id, "id")}`),
    },
    ocr: {
      analyze: (input: ClientOcrAnalyzeInput): Promise<ClientOcrResult> =>
        tx.request<ClientOcrResult>("POST", "/client/ocr/analyze", input),
    },
    /** 利用者 要配慮情報（Wave 1 新設 — client:sensitive スコープ）*/
    sensitive: {
      get: (clientId: string) =>
        tx.request<ClientSensitive | null>("GET", `/client/clients/${pathParam(clientId, "clientId")}/sensitive`),
      upsert: (clientId: string, input: UpsertClientSensitiveInput) =>
        tx.request<ClientSensitive>("PUT", `/client/clients/${pathParam(clientId, "clientId")}/sensitive`, toApiCamel(input as Record<string, unknown>)),
    },
    /** 服薬スケジュール（Wave 1 新設）*/
    medicationSchedules: {
      list: (clientId: string) =>
        tx.request<ClientMedicationSchedule[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/medication-schedules`),
      create: (clientId: string, input: CreateClientMedicationScheduleInput) =>
        tx.request<ClientMedicationSchedule>("POST", `/client/clients/${pathParam(clientId, "clientId")}/medication-schedules`, toApiCamel(input as Record<string, unknown>)),
      update: (clientId: string, id: string, input: UpdateClientMedicationScheduleInput) =>
        tx.request<ClientMedicationSchedule>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/medication-schedules/${pathParam(id, "id")}`, toApiCamel(input as Record<string, unknown>)),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/medication-schedules/${pathParam(id, "id")}`),
    },
    /** 食事プロファイル（Wave 1 新設 — 1:1）*/
    dietary: {
      get: (clientId: string) =>
        tx.request<ClientDietary | null>("GET", `/client/clients/${pathParam(clientId, "clientId")}/dietary`),
      upsert: (clientId: string, input: UpsertClientDietaryInput) =>
        tx.request<ClientDietary>("PUT", `/client/clients/${pathParam(clientId, "clientId")}/dietary`, toApiCamel(input as Record<string, unknown>)),
    },
    /** 利用者スケジュール（Wave 2 新設 — schedule モジュール）*/
    schedules: {
      /** 一覧取得（日付・月・利用者・事業所・ステータスでフィルタ可）
       * NOTE: クエリパラメータは snake_case のまま送信（toApiCamel を通さない）。
       * API は facility_id / client_id / date / month / status を snake_case で受け取る。
       */
      list: (params?: ListClientSchedulesQuery) => {
        const qs = params ? "?" + new URLSearchParams(
          Object.fromEntries(
            Object.entries(params)
              .filter(([, v]) => v !== undefined && v !== null)
              .map(([k, v]) => [k, String(v)])
          )
        ).toString() : "";
        return tx.request<ClientSchedule[]>("GET", `/schedule/schedules${qs}`);
      },
      /** 今日のスケジュール一覧（date=today のショートカット）*/
      listToday: (facilityId?: string) => {
        const today = jstToday();
        const qs = new URLSearchParams({ date: today, ...(facilityId ? { facility_id: facilityId } : {}) }).toString();
        return tx.request<ClientSchedule[]>("GET", `/schedule/schedules?${qs}`);
      },
      /** 単件取得 */
      get: (id: string) => tx.request<ClientSchedule>("GET", `/schedule/schedules/${pathParam(id, "id")}`),
      /** 新規作成 */
      create: (input: CreateClientScheduleInput) =>
        tx.request<ClientSchedule>("POST", "/schedule/schedules", toApiCamel(input as Record<string, unknown>)),
      /**
       * 利用予定の一括作成（POST /schedule/schedules/bulk）
       * 「来週の予定をまとめて入れて」を 1 コール = 1 承認で成立させる入口。**部分成功**
       * （1 行の失敗で全体を落とさない）。最大 100 行。
       */
      bulkCreate: (input: BulkRowsInput<CreateClientScheduleInput>) =>
        tx.request<BulkWriteSummary>("POST", "/schedule/schedules/bulk", {
          rows: input.rows.map((row) => toApiCamel(row as Record<string, unknown>)),
        }),
      /**
       * 出欠の一括確定（PATCH /schedule/schedules/bulk-attendance）
       * 朝の出欠を 20 人分まとめて確定する現場需要向け。**部分成功**。最大 100 行。
       */
      bulkMarkAttendance: (input: BulkRowsInput<BulkAttendanceRowInput>) =>
        tx.request<BulkWriteSummary>("PATCH", "/schedule/schedules/bulk-attendance", input),
      /** 更新（ステータス・欠席理由・備考等） */
      update: (id: string, input: UpdateClientScheduleInput) =>
        tx.request<ClientSchedule>("PATCH", `/schedule/schedules/${pathParam(id, "id")}`, toApiCamel(input as Record<string, unknown>)),
      /** 出欠確定（attended / absent）*/
      updateAttendance: (id: string, input: AttendanceUpdateInput) =>
        tx.request<ClientSchedule>("PATCH", `/schedule/schedules/${pathParam(id, "id")}/attendance`, toApiCamel(input as Record<string, unknown>)),
      /** キャンセル */
      cancel: (id: string, note?: string) =>
        tx.request<ClientSchedule>("PATCH", `/schedule/schedules/${pathParam(id, "id")}`, { status: "cancelled", ...(note ? { note } : {}) }),
      /** 削除（論理削除 — deleted_at が立つ） */
      delete: (id: string) => tx.request<void>("DELETE", `/schedule/schedules/${pathParam(id, "id")}`),
      /** 月次スケジュール一括生成（service_plans の service_days から regular 行を冪等生成）*/
      generateMonthly: (input: GenerateMonthlyScheduleInput) =>
        tx.request<GenerateMonthlyScheduleResult>("POST", "/schedule/generate", toApiCamel(input as Record<string, unknown>)),
    },
    handover: {
      /** GET /client/handover — 事業所 × 日付の利用者ごとの引き継ぎの要点（注意点・食事形態・直近 3 日の申し送り・医療の注意・今日の要観察） */
      get: (params: ClientHandoverQuery) =>
        tx.request<ClientHandoverDigest>("GET", `/client/handover${buildQueryString(params)}`),
    },
    processSettings: {
      list: (params: ClientProcessSettingsQuery) =>
        tx.request<ClientProcessSetting[]>("GET", `/client/process-settings${buildQueryString(params)}`),
      /** PUT /client/process-settings — 1 人 × 1 事業所の「やらない」を置き換える（空で全部「やる」・制度の必須は 400） */
      set: (input: SetClientProcessSettingsInput) =>
        tx.request<ClientProcessSetting>("PUT", "/client/process-settings", input),
      /** PATCH /client/process-settings — 1 人 × 1 事業所 × 1 工程の「やらない」を付け外す（ほかの工程に触らない・制度の必須は 400） */
      setOne: (input: SetClientProcessExclusionInput) =>
        tx.request<ClientProcessSetting>("PATCH", "/client/process-settings", input),
    },
  };
}

/** 証・資格情報（insurance モジュール）*/
export function createInsuranceNamespace(tx: SdkTransport) {
  return {
    iryoClientConditions: {
      list: (clientId: string) =>
        tx.request<IryoClientCondition[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/iryo-client-conditions`),
      create: (clientId: string, input: CreateIryoClientConditionInput) =>
        tx.request<IryoClientCondition>("POST", `/client/clients/${pathParam(clientId, "clientId")}/iryo-client-conditions`, input),
      update: (clientId: string, id: string, input: UpdateIryoClientConditionInput) =>
        tx.request<IryoClientCondition>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/iryo-client-conditions/${pathParam(id, "id")}`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/iryo-client-conditions/${pathParam(id, "id")}`),
    },
    otherStationUsages: {
      list: (clientId: string) =>
        tx.request<OtherStationUsage[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/other-station-usages`),
      create: (clientId: string, input: CreateOtherStationUsageInput) =>
        tx.request<OtherStationUsage>("POST", `/client/clients/${pathParam(clientId, "clientId")}/other-station-usages`, input),
      update: (clientId: string, id: string, input: UpdateOtherStationUsageInput) =>
        tx.request<OtherStationUsage>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/other-station-usages/${pathParam(id, "id")}`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/other-station-usages/${pathParam(id, "id")}`),
    },
    iryoLimitCertificates: {
      list: (clientId: string) =>
        tx.request<IryoLimitCertificate[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/iryo-limit-certificates`),
      create: (clientId: string, input: CreateIryoLimitCertificateInput) =>
        tx.request<IryoLimitCertificate>("POST", `/client/clients/${pathParam(clientId, "clientId")}/iryo-limit-certificates`, input),
      update: (clientId: string, id: string, input: UpdateIryoLimitCertificateInput) =>
        tx.request<IryoLimitCertificate>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/iryo-limit-certificates/${pathParam(id, "id")}`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/iryo-limit-certificates/${pathParam(id, "id")}`),
    },
    iryoHokenRegistrations: {
      list: (clientId: string) =>
        tx.request<IryoHokenRegistration[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/iryo-hoken-registrations`),
      create: (clientId: string, input: CreateIryoHokenRegistrationInput) =>
        tx.request<IryoHokenRegistration>("POST", `/client/clients/${pathParam(clientId, "clientId")}/iryo-hoken-registrations`, input),
      update: (clientId: string, id: string, input: UpdateIryoHokenRegistrationInput) =>
        tx.request<IryoHokenRegistration>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/iryo-hoken-registrations/${pathParam(id, "id")}`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/iryo-hoken-registrations/${pathParam(id, "id")}`),
    },
    /** 介護認定（旧 client.clientCertifications から移管）*/
    certifications: {
      list: (clientId: string) =>
        tx.request<CareCertification[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/certifications`),
      /** GET /client/clients/:client_id/certifications/current — その日に有効な介護認定（無ければいちばん新しい認定・0 件なら null） */
      current: (clientId: string, params?: CurrentInsuranceQuery) =>
        tx.request<CareCertification | null>("GET", `/client/clients/${pathParam(clientId, "clientId")}/certifications/current${buildQueryString(params)}`),
      create: (clientId: string, input: CreateCareCertificationInput) =>
        tx.request<CareCertification>("POST", `/client/clients/${pathParam(clientId, "clientId")}/certifications`, toApiCamel(input as Record<string, unknown>)),
      update: (clientId: string, id: string, input: UpdateCareCertificationInput) =>
        tx.request<CareCertification>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/certifications/${pathParam(id, "id")}`, toApiCamel(input as Record<string, unknown>)),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/certifications/${pathParam(id, "id")}`),
    },
    /**
     * 保険証（被保険者証）の期間履歴 — client.insurance_registrations
     *
     * web の upsert（validFrom 一致なら UPDATE / それ以外は INSERT）とは違い、API は
     * create / update / delete に分解されている（AI エージェントが「更新したつもりで
     * 新規行が増える」事故を防ぐため）。期間が既存と重なる create / update は 409。
     */
    registrations: {
      /** GET /client/clients/:client_id/registrations（新しい期間が先頭） */
      list: (clientId: string) =>
        tx.request<InsuranceRegistration[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/registrations`),
      /** POST /client/clients/:client_id/registrations */
      create: (clientId: string, input: CreateInsuranceRegistrationInput) =>
        tx.request<InsuranceRegistration>("POST", `/client/clients/${pathParam(clientId, "clientId")}/registrations`, input),
      /** PATCH /client/clients/:client_id/registrations/:registration_id */
      update: (clientId: string, registrationId: string, input: UpdateInsuranceRegistrationInput) =>
        tx.request<InsuranceRegistration>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/registrations/${pathParam(registrationId, "registrationId")}`, input),
      /** DELETE /client/clients/:client_id/registrations/:registration_id */
      delete: (clientId: string, registrationId: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/registrations/${pathParam(registrationId, "registrationId")}`),
      /** GET /client/clients/:client_id/registrations/current — その日に有効な被保険者証（無ければ null） */
      current: (clientId: string, params?: CurrentInsuranceQuery) =>
        tx.request<CurrentInsuranceRegistration | null>("GET", `/client/clients/${pathParam(clientId, "clientId")}/registrations/current${buildQueryString(params)}`),
      /** GET /client/registrations/current — 全利用者の、その日に有効な被保険者証（登録の無い利用者は含まない） */
      listCurrent: (params?: CurrentInsuranceQuery) =>
        tx.request<CurrentInsuranceRegistration[]>("GET", `/client/registrations/current${buildQueryString(params)}`),
    },
    /** 負担割合証 — client.copay_certificates（毎年 8/1 切替） */
    copayCertificates: {
      /** GET /client/clients/:client_id/copay-certificates */
      list: (clientId: string) =>
        tx.request<CopayCertificate[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/copay-certificates`),
      /** POST /client/clients/:client_id/copay-certificates */
      create: (clientId: string, input: CreateCopayCertificateInput) =>
        tx.request<CopayCertificate>("POST", `/client/clients/${pathParam(clientId, "clientId")}/copay-certificates`, input),
      /** PATCH /client/clients/:client_id/copay-certificates/:copay_certificate_id */
      update: (clientId: string, copayCertificateId: string, input: UpdateCopayCertificateInput) =>
        tx.request<CopayCertificate>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/copay-certificates/${pathParam(copayCertificateId, "copayCertificateId")}`, input),
      /** DELETE /client/clients/:client_id/copay-certificates/:copay_certificate_id */
      delete: (clientId: string, copayCertificateId: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/copay-certificates/${pathParam(copayCertificateId, "copayCertificateId")}`),
    },
    addressExceptionRegistrations: {
      /** GET /client/clients/:client_id/address-exception-registrations */
      list: (clientId: string) =>
        tx.request<AddressExceptionRegistration[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/address-exception-registrations`),
      /** POST /client/clients/:client_id/address-exception-registrations */
      create: (clientId: string, input: CreateAddressExceptionRegistrationInput) =>
        tx.request<AddressExceptionRegistration>("POST", `/client/clients/${pathParam(clientId, "clientId")}/address-exception-registrations`, input),
      /** PATCH /client/clients/:client_id/address-exception-registrations/:address_exception_registration_id */
      update: (clientId: string, addressExceptionRegistrationId: string, input: UpdateAddressExceptionRegistrationInput) =>
        tx.request<AddressExceptionRegistration>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/address-exception-registrations/${pathParam(addressExceptionRegistrationId, "addressExceptionRegistrationId")}`, input),
      /** DELETE /client/clients/:client_id/address-exception-registrations/:address_exception_registration_id */
      delete: (clientId: string, addressExceptionRegistrationId: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/address-exception-registrations/${pathParam(addressExceptionRegistrationId, "addressExceptionRegistrationId")}`),
    },
    burdenLimitCertificates: {
      /** GET /client/clients/:client_id/burden-limit-certificates */
      list: (clientId: string) =>
        tx.request<BurdenLimitCertificate[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/burden-limit-certificates`),
      /** POST /client/clients/:client_id/burden-limit-certificates */
      create: (clientId: string, input: CreateBurdenLimitCertificateInput) =>
        tx.request<BurdenLimitCertificate>("POST", `/client/clients/${pathParam(clientId, "clientId")}/burden-limit-certificates`, input),
      /** PATCH /client/clients/:client_id/burden-limit-certificates/:burden_limit_certificate_id */
      update: (clientId: string, burdenLimitCertificateId: string, input: UpdateBurdenLimitCertificateInput) =>
        tx.request<BurdenLimitCertificate>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/burden-limit-certificates/${pathParam(burdenLimitCertificateId, "burdenLimitCertificateId")}`, input),
      /** DELETE /client/clients/:client_id/burden-limit-certificates/:burden_limit_certificate_id */
      delete: (clientId: string, burdenLimitCertificateId: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/burden-limit-certificates/${pathParam(burdenLimitCertificateId, "burdenLimitCertificateId")}`),
    },
    /** 公費受給者証（0〜3 件/人） — client.kohi_certificates */
    kohiCertificates: {
      /** GET /client/clients/:client_id/kohi-certificates */
      list: (clientId: string) =>
        tx.request<KohiCertificate[]>("GET", `/client/clients/${pathParam(clientId, "clientId")}/kohi-certificates`),
      /** POST /client/clients/:client_id/kohi-certificates */
      create: (clientId: string, input: CreateKohiCertificateInput) =>
        tx.request<KohiCertificate>("POST", `/client/clients/${pathParam(clientId, "clientId")}/kohi-certificates`, input),
      /** PATCH /client/clients/:client_id/kohi-certificates/:kohi_certificate_id */
      update: (clientId: string, kohiCertificateId: string, input: UpdateKohiCertificateInput) =>
        tx.request<KohiCertificate>("PATCH", `/client/clients/${pathParam(clientId, "clientId")}/kohi-certificates/${pathParam(kohiCertificateId, "kohiCertificateId")}`, input),
      /** DELETE /client/clients/:client_id/kohi-certificates/:kohi_certificate_id */
      delete: (clientId: string, kohiCertificateId: string) =>
        tx.request<void>("DELETE", `/client/clients/${pathParam(clientId, "clientId")}/kohi-certificates/${pathParam(kohiCertificateId, "kohiCertificateId")}`),
    },
    certificates: {
      /** GET /client/certificates — 証・資格の一覧（利用者 × 4 種の要約・期限切れ間近つき） */
      list: (params?: ClientCertificateListQuery) =>
        tx.request<ClientCertificateSummary[]>("GET", `/client/certificates${buildQueryString(params)}`),
    },
  };
}

export function createCustomerNamespace(tx: SdkTransport) {
  return {
    clients: {
      list: (params?: { q?: string }) => {
        const qs = new URLSearchParams();
        if (params?.q) qs.set("q", params.q);
        const q = qs.toString();
        return tx.request<CustomerClient[]>("GET", `/client/customer/clients${q ? `?${q}` : ""}`);
      },
      getOverview: (id: string) =>
        tx.request<CustomerClientOverview>("GET", `/client/customer/clients/${pathParam(id, "id")}/overview`),
      /** GET /client/customer/clients/:id/actual-timeline — 実績タイムライン（記録 4 種 + 送迎 + モニタリング / 評価。facility_id で事業所の印で絞る・none で印の無い行だけ。行の payload に facility_id） */
      getActualTimeline: (id: string, params?: CustomerActualTimelineQuery) =>
        tx.request<CustomerActualTimelineEvent[]>("GET", `/client/customer/clients/${pathParam(id, "id")}/actual-timeline${buildQueryString(params)}`),
      /** GET /client/customer/clients/:id/actual-trend — 実績の推移（区切りごとのバイタル・食事・出席・訪問。months は 1 / 3 / 6 で日・週・月ごと。facility_id で事業所の印で絞る・none で印の無い行だけ。読めないソースは skipped） */
      getActualTrend: (id: string, params?: CustomerActualTrendQuery) =>
        tx.request<CustomerActualTrend>("GET", `/client/customer/clients/${pathParam(id, "id")}/actual-trend${buildQueryString(params)}`),
      /** GET /client/customer/clients/:id/care-trend — 要介護度 × ADL の推移（facility_id でアセスメントの ADL を事業所の印で絞る・none で印の無い行だけ） */
      getCareTrend: (id: string, params?: CustomerFacilityQuery) =>
        tx.request<CustomerCareTrend | null>("GET", `/client/customer/clients/${pathParam(id, "id")}/care-trend${buildQueryString(params)}`),
      /** GET /client/customer/clients/:id/certification-alert — 認定期限・再アセスメントの目安 */
      getCertificationAlert: (id: string) =>
        tx.request<CustomerCertificationAlert | null>("GET", `/client/customer/clients/${pathParam(id, "id")}/certification-alert`),
      /** GET /client/customer/clients/:id/timeline — 利用者タイムライン（介護認定・アセスメント・録音。facility_id でアセスメント・録音を事業所の印で絞る・none で印の無い行だけ） */
      getTimeline: (id: string, params?: CustomerActualTimelineQuery) =>
        tx.request<CustomerTimelineEvent[]>("GET", `/client/customer/clients/${pathParam(id, "id")}/timeline${buildQueryString(params)}`),
      /** GET /client/customer/clients/:id/care-records — 支援記録一覧（記録 4 種 + 送迎） */
      listCareRecords: (id: string, params?: CustomerCareRecordsQuery) =>
        tx.request<CustomerCareRecordEvent[]>("GET", `/client/customer/clients/${pathParam(id, "id")}/care-records${buildQueryString(params)}`),
      /** GET /client/customer/clients/:id/monitorings — モニタリング・計画評価 */
      listMonitorings: (id: string, params?: CustomerActualTimelineQuery) =>
        tx.request<CustomerMonitoringList>("GET", `/client/customer/clients/${pathParam(id, "id")}/monitorings${buildQueryString(params)}`),
    },
    contracts: {
      /** GET /client/customer/contracts — 契約状況つき利用者一覧 */
      list: () => tx.request<CustomerContractClient[]>("GET", "/client/customer/contracts"),
    },
  };
}

export function createIntakeNamespace(tx: SdkTransport) {
  return {
    template: {
      /**
       * テンプレートダウンロード URL を取得
       * GET /client/intake/template
       */
      get: (params?: { type?: "client_wide" }) => {
        const qs = new URLSearchParams();
        if (params?.type) qs.set("type", params.type);
        const q = qs.toString();
        return tx.request<IntakeTemplateResult>(
          "GET",
          `/client/intake/template${q ? `?${q}` : ""}`,
        );
      },
      upload: (file: File | Blob, facilityId: string) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("facility_id", facilityId);
        return tx.requestMultipart<IntakeUploadPreview>("/client/intake/upload", formData);
      },
      commit: (file: File | Blob, facilityId: string, resolutions: IntakeOverlapResolution[] = []) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("facility_id", facilityId);
        if (resolutions.length > 0) formData.append("resolutions", JSON.stringify(resolutions));
        return tx.requestMultipart<IntakeCommitResult>("/client/intake/commit", formData);
      },
    },
    jobs: {
      /**
       * 取込ジョブ一覧
       * GET /client/intake/jobs
       */
      list: (params?: ListImportJobsQuery) => {
        const qs = new URLSearchParams();
        if (params?.status) qs.set("status", params.status);
        if (params?.import_type) qs.set("importType", params.import_type);
        if (params?.limit != null) qs.set("limit", String(params.limit));
        if (params?.offset != null) qs.set("offset", String(params.offset));
        const q = qs.toString();
        return tx.request<ImportJob[]>(
          "GET",
          `/client/intake/jobs${q ? `?${q}` : ""}`,
        );
      },
      /**
       * 取込ジョブ詳細
       * GET /client/intake/jobs/:id
       */
      get: (id: string) => tx.request<ImportJob>("GET", `/client/intake/jobs/${pathParam(id, "id")}`),
      /** POST /client/intake/jobs/:id/cancel — 進行中（pending / processing）の取込ジョブを取り消す */
      cancel: (id: string) => tx.request<void>("POST", `/client/intake/jobs/${pathParam(id, "id")}/cancel`),
    },
  };
}
