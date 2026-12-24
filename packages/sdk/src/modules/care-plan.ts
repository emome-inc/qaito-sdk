
import type {
  AttachNursingReportPhotoBody,
  CarePlanClientServicePlanList,
  CarePlanConferenceCalendarResult,
  CarePlanDraftSources,
  CarePlanMaterials,
  CarePlanNewPlanMaterials,
  CarePlanOverview,
  Careplan,
  CareplanAiResult,
  CareplanConference,
  CareplanDetail,
  CareplanNeed,
  CareplanOcrAnalyzeInput,
  CareplanProgressNote,
  CareplanSchedule,
  CreateCareplanConferenceInput,
  CreateCareplanInput,
  CreateCareplanNeedInput,
  CreateCareplanProgressNoteInput,
  CreateCareplanScheduleInput,
  CreateClientCarePlanInput,
  CreateClientProgressNoteInput,
  CreateDayservicePlanInput,
  CreateEquipmentPlanInput,
  CreateHomecarePlanInput,
  CreateKyotakuIntakeInput,
  CreateKyotakuPlanPhraseInput,
  CreateNursingInformationProvisionInput,
  CreateNursingIntakeInput,
  CreateNursingPlanInput,
  CreateNursingPressureUlcerPlanInput,
  CreateNursingReportFromSourcesInput,
  CreateNursingReportInput,
  CreateRehabAssessmentInput,
  CreateRehabConferenceInput,
  CreateRehabDoctorInstructionInput,
  CreateRehabPlanInput,
  CreateSupportPlanInput,
  CreateTrainingPlanDetailInput,
  CreateYoboBasicInfoInput,
  CreateYoboEvaluationInput,
  CreateYoboPlanInput,
  CreatedClientCarePlan,
  DayservicePlanDraft,
  DayservicePlanWithDetails,
  DeleteCareplanRowOptions,
  DraftNursingIntakeInput,
  DraftNursingPlanInput,
  EquipmentPlan,
  FormAiEdit,
  FormAiEditInput,
  GenerateCareplanDraftInput,
  HomecarePlan,
  HomecarePlanStatus,
  InformationProvisionDraftQuery,
  InformationProvisionQuery,
  InformationProvisionTransitionInput,
  KyotakuClientPlanList,
  KyotakuFormSettings,
  KyotakuHomeCounts,
  KyotakuIntake,
  KyotakuIntakeRegistration,
  KyotakuMonitoringBundle,
  KyotakuMonthJudgements,
  KyotakuOriginDocumentLink,
  KyotakuPlanPhrase,
  ListClientProgressNotesQuery,
  ListEquipmentQuery,
  ListHomecarePlansQuery,
  ListNursingDocumentCopiesQuery,
  ListNursingPlansQuery,
  ListNursingReportStatusesQuery,
  ListRehabPlansQuery,
  ListSupportPlansParams,
  ListTrainingPlanDetailsQuery,
  MarkNursingReportSentInput,
  NursingDocumentCopySummary,
  NursingInformationMemo,
  NursingInformationProvision,
  NursingIntakeDraftResult,
  NursingIntakeRecord,
  NursingPlan,
  NursingPlanAutoFields,
  NursingPlanAutoFieldsQuery,
  NursingPlanDraftResult,
  NursingPlanVisitStaffTypes,
  NursingPlanVisitStaffTypesQuery,
  NursingPressureUlcerDraft,
  NursingPressureUlcerPlan,
  NursingReport,
  NursingReportDraft,
  NursingReportPhoto,
  NursingReportQuoteSources,
  NursingReportRevision,
  NursingReportStatusRow,
  NursingReportWithAiStatus,
  PrintableDocument,
  ReceiveExternalKyotakuPlanInput,
  RegenerateNursingReportDraftInput,
  RegisterKyotakuIntakeClientInput,
  RehabAssessment,
  RehabConference,
  RehabDoctorInstruction,
  RehabPlan,
  ReplaceCarePlanMaterialsInput,
  ReplaceEquipmentPlanItemsInput,
  ReplaceHomecarePatternsInput,
  ReportPrintQuery,
  SaveCarePlanDraftSourcesInput,
  SaveKyotakuFormSettingsInput,
  SupportPlan,
  TrainingPlanDetail,
  TrainingPlanDetailCreateInput,
  TrainingPlanDetailRecord,
  TrainingPlanDetailUpdateInput,
  TrainingPlanDraft,
  UpdateCareplanConferenceInput,
  UpdateCareplanInput,
  UpdateCareplanNeedInput,
  UpdateCareplanProgressNoteInput,
  UpdateCareplanScheduleInput,
  UpdateCareplanStatusInput,
  UpdateDayservicePlanInput,
  UpdateDayservicePlanStatusInput,
  UpdateEquipmentPlanInput,
  UpdateHomecarePlanInput,
  UpdateKyotakuIntakeInput,
  UpdateKyotakuPlanPhraseInput,
  UpdateNursingInformationProvisionInput,
  UpdateNursingIntakeInput,
  UpdateNursingPlanInput,
  UpdateNursingPressureUlcerPlanInput,
  UpdateNursingReportInput,
  UpdateRehabAssessmentInput,
  UpdateRehabConferenceInput,
  UpdateRehabDoctorInstructionInput,
  UpdateRehabPlanInput,
  UpdateSupportPlanInput,
  UpdateTrainingPlanDetailInput,
  UpdateYoboBasicInfoInput,
  UpdateYoboEvaluationInput,
  UpdateYoboPlanInput,
  YoboBasicInfo,
  YoboEvaluation,
  YoboPlan,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString, toApiCamel } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createCareplanNamespace(tx: SdkTransport) {
  return {
    plans: {
      list: (params?: { client_id?: string; status?: string }) => {
        const qs = new URLSearchParams();
        if (params?.client_id) qs.set("client_id", params.client_id);
        if (params?.status) qs.set("status", params.status);
        const q = qs.toString();
        return tx.request<Careplan[]>("GET", `/care-plan/plans${q ? `?${q}` : ""}`);
      },
      get: (id: string) => tx.request<CareplanDetail>("GET", `/care-plan/plans/${pathParam(id, "id")}`),
      create: (input: CreateCareplanInput) => tx.request<CareplanDetail>("POST", "/care-plan/plans", input),
      update: (id: string, input: UpdateCareplanInput) =>
        tx.request<CareplanDetail>("PATCH", `/care-plan/plans/${pathParam(id, "id")}`, input),
      updateStatus: (id: string, input: UpdateCareplanStatusInput) =>
        tx.request<Careplan>("PATCH", `/care-plan/plans/${pathParam(id, "id")}/status`, input),
      delete: (id: string) => tx.request<void>("DELETE", `/care-plan/plans/${pathParam(id, "id")}`),
      needs: {
        list: (id: string) =>
          tx.request<CareplanNeed[]>("GET", `/care-plan/plans/${pathParam(id, "id")}/needs`),
        /** POST /care-plan/plans/:id/needs — 第2表に 1 行足す（下書きの計画だけ。sortOrder を省けば末尾） */
        create: (id: string, input: CreateCareplanNeedInput) =>
          tx.request<CareplanNeed>("POST", `/care-plan/plans/${pathParam(id, "id")}/needs`, input),
        /** PATCH /care-plan/plans/:id/needs/:needId — 第2表の 1 行を直す（渡したキーだけ・空文字で消す） */
        update: (id: string, needId: string, input: UpdateCareplanNeedInput) =>
          tx.request<CareplanNeed>("PATCH", `/care-plan/plans/${pathParam(id, "id")}/needs/${pathParam(needId, "needId")}`, input),
        /** DELETE /care-plan/plans/:id/needs/:needId — 第2表の 1 行を消す（下書きの計画だけ。options.updatedAt = 読んだときの行の版・違えば 409） */
        delete: (id: string, needId: string, options?: DeleteCareplanRowOptions) =>
          tx.request<null>("DELETE", `/care-plan/plans/${pathParam(id, "id")}/needs/${pathParam(needId, "needId")}${buildQueryString(options ?? {})}`),
      },
      schedules: {
        list: (id: string) =>
          tx.request<CareplanSchedule[]>("GET", `/care-plan/plans/${pathParam(id, "id")}/schedules`),
        /** POST /care-plan/plans/:id/schedules — 第3表に 1 行足す（下書きの計画だけ） */
        create: (id: string, input: CreateCareplanScheduleInput) =>
          tx.request<CareplanSchedule>("POST", `/care-plan/plans/${pathParam(id, "id")}/schedules`, input),
        /** PATCH /care-plan/plans/:id/schedules/:scheduleId — 第3表の 1 行を直す（渡したキーだけ・空文字で消す） */
        update: (id: string, scheduleId: string, input: UpdateCareplanScheduleInput) =>
          tx.request<CareplanSchedule>("PATCH", `/care-plan/plans/${pathParam(id, "id")}/schedules/${pathParam(scheduleId, "scheduleId")}`, input),
        /** DELETE /care-plan/plans/:id/schedules/:scheduleId — 第3表の 1 行を消す（下書きの計画だけ） */
        delete: (id: string, scheduleId: string, options?: DeleteCareplanRowOptions) =>
          tx.request<null>("DELETE", `/care-plan/plans/${pathParam(id, "id")}/schedules/${pathParam(scheduleId, "scheduleId")}${buildQueryString(options ?? {})}`),
      },
      conferences: {
        /** GET /care-plan/plans/:id/conferences — サービス担当者会議の要点（第4表）の一覧（開催日の新しい順） */
        list: (id: string) =>
          tx.request<CareplanConference[]>("GET", `/care-plan/plans/${pathParam(id, "id")}/conferences`),
        /** POST /care-plan/plans/:id/conferences — サービス担当者会議の要点（第4表）を記録 */
        create: (id: string, input: CreateCareplanConferenceInput) =>
          tx.request<CareplanConference>("POST", `/care-plan/plans/${pathParam(id, "id")}/conferences`, input),
        /** PATCH /care-plan/plans/:id/conferences/:conferenceId — サービス担当者会議の要点を更新（null で空にする） */
        update: (id: string, conferenceId: string, input: UpdateCareplanConferenceInput) =>
          tx.request<CareplanConference>("PATCH", `/care-plan/plans/${pathParam(id, "id")}/conferences/${pathParam(conferenceId, "conferenceId")}`, input),
        /** DELETE /care-plan/plans/:id/conferences/:conferenceId — 論理削除（法定保存） */
        delete: (id: string, conferenceId: string) =>
          tx.request<null>("DELETE", `/care-plan/plans/${pathParam(id, "id")}/conferences/${pathParam(conferenceId, "conferenceId")}`),
      },
      progressNotes: {
        /** GET /care-plan/plans/:id/progress-notes — 居宅介護支援経過（第5表）の一覧 */
        list: (id: string) =>
          tx.request<CareplanProgressNote[]>("GET", `/care-plan/plans/${pathParam(id, "id")}/progress-notes`),
        /** POST /care-plan/plans/:id/progress-notes — 居宅介護支援経過を 1 件追記（消すのは論理削除） */
        create: (id: string, input: CreateCareplanProgressNoteInput) =>
          tx.request<CareplanProgressNote>("POST", `/care-plan/plans/${pathParam(id, "id")}/progress-notes`, input),
        /** PATCH /care-plan/plans/:id/progress-notes/:noteId — 居宅介護支援経過を更新 */
        update: (id: string, noteId: string, input: UpdateCareplanProgressNoteInput) =>
          tx.request<CareplanProgressNote>("PATCH", `/care-plan/plans/${pathParam(id, "id")}/progress-notes/${pathParam(noteId, "noteId")}`, input),
        /** DELETE /care-plan/plans/:id/progress-notes/:noteId — 論理削除（法定保存） */
        delete: (id: string, noteId: string) =>
          tx.request<null>("DELETE", `/care-plan/plans/${pathParam(id, "id")}/progress-notes/${pathParam(noteId, "noteId")}`),
      },
      generateDraft: (input: GenerateCareplanDraftInput) =>
        tx.request<CareplanAiResult>("POST", "/care-plan/plans/generate-draft", input),
      pdf: (id: string, type?: "all" | "sheet1" | "sheet2" | "sheet3") => {
        const q = type ? `?type=${type}` : "";
        return tx.request<Blob>("GET", `/care-plan/plans/${id}/pdf${q}`);
      },
    },
    clientPlans: {
      /** GET /kyotaku-plan/clients/:client_id/plans — 利用者のケアプランの版・今のケアプラン・期間の重なり（?date= 省略時は今日） */
      list: (clientId: string, params?: { date?: string }) => {
        const query = params?.date ? `?date=${encodeURIComponent(params.date)}` : "";
        return tx.request<KyotakuClientPlanList>("GET", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/plans${query}`);
      },
      /** POST /kyotaku-plan/clients/:client_id/plans/external — 外の居宅のケアプランを受け取る（intake=ocr|manual・下書きで入る。ocr は元の書類を staging〔用途 kyotaku_plan_origin〕に置いて stagedId を渡す） */
      receiveExternal: (clientId: string, input: ReceiveExternalKyotakuPlanInput) =>
        tx.request<Careplan>("POST", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/plans/external`, input),
      /** GET /kyotaku-plan/plans/:id/origin-document — 読み取りで受け取った元の書類の短期の署名 URL（元の書類が無い計画は 404） */
      originDocument: (planId: string) =>
        tx.request<KyotakuOriginDocumentLink>("GET", `/kyotaku-plan/plans/${pathParam(planId, "planId")}/origin-document`),
    },
    home: {
      /** GET /kyotaku-plan/home — 居宅介護のホームの「今月やること」の件数（?view=mine|all・既定は mine・facility_id はモニタリングの数の事業所。読めないソースの件数は返らない） */
      get: (params?: { view?: "mine" | "all"; facility_id?: string }) => {
        const q = new URLSearchParams();
        if (params?.view) q.set("view", params.view);
        if (params?.facility_id) q.set("facility_id", params.facility_id);
        const qs = q.toString();
        return tx.request<KyotakuHomeCounts>("GET", `/kyotaku-plan/home${qs ? `?${qs}` : ""}`);
      },
    },
    processJudgements: {
      /** GET /kyotaku-plan/process-judgements — 居宅の、利用者 × 月の記録の判定（外せない工程の記録もれ・運営基準減算の候補・連携の加算） */
      get: (params: { facility_id: string; month: string; client_id?: string }) => {
        const q: Record<string, string> = { facility_id: params.facility_id, month: params.month };
        if (params.client_id) q.client_id = params.client_id;
        return tx.request<KyotakuMonthJudgements>("GET", `/kyotaku-plan/process-judgements?${new URLSearchParams(q)}`);
      },
    },
    monitoringBundle: {
      /** GET /kyotaku-plan/clients/:client_id/monitoring-bundle — 利用者のモニタリングの束（回の一覧・選んだ回〔?pick_id=・省けば実施日の新しい回〕の紙の値・対象にできるケアプラン） */
      get: (clientId: string, params?: { pick_id?: string }) => {
        const query = params?.pick_id ? `?pick_id=${encodeURIComponent(params.pick_id)}` : "";
        return tx.request<KyotakuMonitoringBundle>("GET", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/monitoring-bundle${query}`);
      },
    },
    clientProgressNotes: {
      /** GET /kyotaku-plan/clients/:client_id/progress-notes — 利用者の居宅介護支援経過（第5表・新しい順。?from=&to=&kind=） */
      list: (clientId: string, params?: ListClientProgressNotesQuery) => {
        const q = new URLSearchParams();
        if (params?.from) q.set("from", params.from);
        if (params?.to) q.set("to", params.to);
        if (params?.kind) q.set("kind", params.kind);
        const qs = q.toString();
        return tx.request<CareplanProgressNote[]>("GET", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/progress-notes${qs ? `?${qs}` : ""}`);
      },
      /** POST /kyotaku-plan/clients/:client_id/progress-notes — 利用者の居宅介護支援経過を書く（carePlanId を省けば計画に結ばない） */
      create: (clientId: string, input: CreateClientProgressNoteInput) =>
        tx.request<CareplanProgressNote>("POST", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/progress-notes`, input),
      /** PATCH /kyotaku-plan/clients/:client_id/progress-notes/:note_id — 利用者の居宅介護支援経過を直す */
      update: (clientId: string, noteId: string, input: UpdateCareplanProgressNoteInput) =>
        tx.request<CareplanProgressNote>("PATCH", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/progress-notes/${pathParam(noteId, "noteId")}`, input),
      /** DELETE /kyotaku-plan/clients/:client_id/progress-notes/:note_id — 論理削除（法定保存） */
      delete: (clientId: string, noteId: string) =>
        tx.request<null>("DELETE", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/progress-notes/${pathParam(noteId, "noteId")}`),
      /** GET /kyotaku-plan/clients/:client_id/progress-notes/form — 第5表の xlsx（期間で・?from=&to=） */
      form: (clientId: string, params?: { from?: string; to?: string }) => {
        const q = new URLSearchParams();
        if (params?.from) q.set("from", params.from);
        if (params?.to) q.set("to", params.to);
        const qs = q.toString();
        return tx.request<Blob>("GET", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/progress-notes/form${qs ? `?${qs}` : ""}`);
      },
    },
    conferences: {
      /** POST /kyotaku-plan/plans/:plan_id/conferences/:conference_id/calendar — 招集した会議を呼んだ人のカレンダーに入れる */
      addToCalendar: (planId: string, conferenceId: string) =>
        tx.request<CarePlanConferenceCalendarResult>("POST", `/kyotaku-plan/plans/${pathParam(planId, "planId")}/conferences/${pathParam(conferenceId, "conferenceId")}/calendar`),
    },
    yoboPlans: {
      /** GET /kyotaku-plan/clients/:client_id/yobo-plans — 利用者の介護予防サービス・支援計画書（日付の新しい順） */
      list: (clientId: string) =>
        tx.request<YoboPlan[]>("GET", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/yobo-plans`),
      /** POST /kyotaku-plan/clients/:client_id/yobo-plans — 介護予防サービス・支援計画書を作る */
      create: (clientId: string, input: CreateYoboPlanInput) =>
        tx.request<YoboPlan>("POST", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/yobo-plans`, input),
      /** GET /kyotaku-plan/yobo-plans/:id — 1 件 */
      get: (id: string) => tx.request<YoboPlan>("GET", `/kyotaku-plan/yobo-plans/${pathParam(id, "id")}`),
      /** PATCH /kyotaku-plan/yobo-plans/:id — 直す（渡したキーだけ） */
      update: (id: string, input: UpdateYoboPlanInput) =>
        tx.request<YoboPlan>("PATCH", `/kyotaku-plan/yobo-plans/${pathParam(id, "id")}`, input),
      /** DELETE /kyotaku-plan/yobo-plans/:id — 論理削除 */
      delete: (id: string) =>
        tx.request<{ deleted: true }>("DELETE", `/kyotaku-plan/yobo-plans/${pathParam(id, "id")}`),
      /** GET /kyotaku-plan/yobo-plans/:id/pdf — 介護予防サービス・支援計画書の PDF（出力の記録を残す） */
      pdf: (id: string): Promise<Blob> =>
        tx.requestBlob("GET", `/kyotaku-plan/yobo-plans/${pathParam(id, "id")}/pdf`),
    },
    yoboEvaluations: {
      /** GET /kyotaku-plan/clients/:client_id/yobo-evaluations — 利用者の介護予防支援・サービス評価表（日付の新しい順） */
      list: (clientId: string) =>
        tx.request<YoboEvaluation[]>("GET", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/yobo-evaluations`),
      /** POST /kyotaku-plan/clients/:client_id/yobo-evaluations — 介護予防支援・サービス評価表を作る */
      create: (clientId: string, input: CreateYoboEvaluationInput) =>
        tx.request<YoboEvaluation>("POST", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/yobo-evaluations`, input),
      /** GET /kyotaku-plan/yobo-evaluations/:id — 1 件 */
      get: (id: string) =>
        tx.request<YoboEvaluation>("GET", `/kyotaku-plan/yobo-evaluations/${pathParam(id, "id")}`),
      /** PATCH /kyotaku-plan/yobo-evaluations/:id — 直す（渡したキーだけ） */
      update: (id: string, input: UpdateYoboEvaluationInput) =>
        tx.request<YoboEvaluation>("PATCH", `/kyotaku-plan/yobo-evaluations/${pathParam(id, "id")}`, input),
      /** DELETE /kyotaku-plan/yobo-evaluations/:id — 論理削除 */
      delete: (id: string) =>
        tx.request<{ deleted: true }>("DELETE", `/kyotaku-plan/yobo-evaluations/${pathParam(id, "id")}`),
      /** GET /kyotaku-plan/yobo-evaluations/:id/pdf — 介護予防支援・サービス評価表の PDF（出力の記録を残す） */
      pdf: (id: string): Promise<Blob> =>
        tx.requestBlob("GET", `/kyotaku-plan/yobo-evaluations/${pathParam(id, "id")}/pdf`),
    },
    yoboBasicInfos: {
      /** GET /kyotaku-plan/clients/:client_id/yobo-basic-infos — 利用者の利用者基本情報（予防）（日付の新しい順） */
      list: (clientId: string) =>
        tx.request<YoboBasicInfo[]>("GET", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/yobo-basic-infos`),
      /** POST /kyotaku-plan/clients/:client_id/yobo-basic-infos — 利用者基本情報（予防）を作る */
      create: (clientId: string, input: CreateYoboBasicInfoInput) =>
        tx.request<YoboBasicInfo>("POST", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/yobo-basic-infos`, input),
      /** GET /kyotaku-plan/yobo-basic-infos/:id — 1 件 */
      get: (id: string) =>
        tx.request<YoboBasicInfo>("GET", `/kyotaku-plan/yobo-basic-infos/${pathParam(id, "id")}`),
      /** PATCH /kyotaku-plan/yobo-basic-infos/:id — 直す（渡したキーだけ） */
      update: (id: string, input: UpdateYoboBasicInfoInput) =>
        tx.request<YoboBasicInfo>("PATCH", `/kyotaku-plan/yobo-basic-infos/${pathParam(id, "id")}`, input),
      /** DELETE /kyotaku-plan/yobo-basic-infos/:id — 論理削除 */
      delete: (id: string) =>
        tx.request<{ deleted: true }>("DELETE", `/kyotaku-plan/yobo-basic-infos/${pathParam(id, "id")}`),
      /** GET /kyotaku-plan/yobo-basic-infos/:id/pdf — 利用者基本情報（予防）の PDF（出力の記録を残す） */
      pdf: (id: string): Promise<Blob> =>
        tx.requestBlob("GET", `/kyotaku-plan/yobo-basic-infos/${pathParam(id, "id")}/pdf`),
      /** GET /kyotaku-plan/clients/:client_id/yobo-basic-info/pdf — 利用者基本情報（予防）を、その日の台帳から組み立てた PDF（版を使わない・出力の記録を残す） */
      livePdf: (clientId: string): Promise<Blob> =>
        tx.requestBlob("GET", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/yobo-basic-info/pdf`),
    },
    clientPrint: {
      /** GET /kyotaku-plan/clients/:clientId/print?items=kind:id,… — 選んだ表を 1 本の PDF に（表の番号の順・出力の記録は表ごと） */
      pdf: (clientId: string, items: string): Promise<Blob> =>
        tx.requestBlob("GET", `/kyotaku-plan/clients/${pathParam(clientId, "clientId")}/print?items=${encodeURIComponent(items)}`),
    },
    formSettings: {
      /** GET /kyotaku-plan/form-settings/:facility_id — 事業所の帳票の設定（無ければ既定） */
      get: (facilityId: string) =>
        tx.request<KyotakuFormSettings>("GET", `/kyotaku-plan/form-settings/${pathParam(facilityId, "facilityId")}`),
      /** PUT /kyotaku-plan/form-settings/:facility_id — 事業所の帳票の設定を保存する */
      save: (facilityId: string, input: SaveKyotakuFormSettingsInput) =>
        tx.request<KyotakuFormSettings>("PUT", `/kyotaku-plan/form-settings/${pathParam(facilityId, "facilityId")}`, input),
    },
    intakes: {
      /** GET /kyotaku-plan/intakes — 相談受付の一覧（?status=・?client_id= で契約した利用者の相談だけ） */
      list: (params?: { status?: string; clientId?: string }) => {
        const q = new URLSearchParams();
        if (params?.status) q.set("status", params.status);
        if (params?.clientId) q.set("client_id", params.clientId);
        const query = q.toString() ? `?${q.toString()}` : "";
        return tx.request<KyotakuIntake[]>("GET", `/kyotaku-plan/intakes${query}`);
      },
      /** POST /kyotaku-plan/intakes — 相談を書く */
      create: (input: CreateKyotakuIntakeInput) =>
        tx.request<KyotakuIntake>("POST", "/kyotaku-plan/intakes", input),
      /** GET /kyotaku-plan/intakes/:id — 1 件 */
      get: (id: string) => tx.request<KyotakuIntake>("GET", `/kyotaku-plan/intakes/${pathParam(id, "id")}`),
      /** PATCH /kyotaku-plan/intakes/:id — 直す（状態は open / closed） */
      update: (id: string, input: UpdateKyotakuIntakeInput) =>
        tx.request<KyotakuIntake>("PATCH", `/kyotaku-plan/intakes/${pathParam(id, "id")}`, input),
      /** POST /kyotaku-plan/intakes/:id/register-client — 契約した人を利用者に登録して結ぶ */
      registerClient: (id: string, input: RegisterKyotakuIntakeClientInput) =>
        tx.request<KyotakuIntakeRegistration>("POST", `/kyotaku-plan/intakes/${pathParam(id, "id")}/register-client`, input),
      /** DELETE /kyotaku-plan/intakes/:id — 論理削除 */
      delete: (id: string) => tx.request<null>("DELETE", `/kyotaku-plan/intakes/${pathParam(id, "id")}`),
    },
    phrases: {
      /** GET /kyotaku-plan/phrases — 雛形・例文の一覧（?field=） */
      list: (params?: { field?: string }) => {
        const query = params?.field ? `?field=${encodeURIComponent(params.field)}` : "";
        return tx.request<KyotakuPlanPhrase[]>("GET", `/kyotaku-plan/phrases${query}`);
      },
      /** POST /kyotaku-plan/phrases — 例文を足す（share = org / facility / mine） */
      create: (input: CreateKyotakuPlanPhraseInput) =>
        tx.request<KyotakuPlanPhrase>("POST", "/kyotaku-plan/phrases", input),
      /** PATCH /kyotaku-plan/phrases/:id — 例文を直す（題・本文・並び） */
      update: (id: string, input: UpdateKyotakuPlanPhraseInput) =>
        tx.request<KyotakuPlanPhrase>("PATCH", `/kyotaku-plan/phrases/${pathParam(id, "id")}`, input),
      /** DELETE /kyotaku-plan/phrases/:id — 論理削除 */
      delete: (id: string) => tx.request<null>("DELETE", `/kyotaku-plan/phrases/${pathParam(id, "id")}`),
    },
    clientServicePlans: {
      /** GET /care-plan/clients/:client_id/plans — 利用者の事業所の計画書の版・元のケアプラン・見直しのきっかけ（?date= 省略時は今日・?facility_id= で事業所の印で絞る・none なら印の無い行だけ） */
      list: (clientId: string, params?: { date?: string; facility_id?: string }) =>
        tx.request<CarePlanClientServicePlanList>("GET", `/care-plan/clients/${pathParam(clientId, "clientId")}/plans${buildQueryString(params)}`),
      /** GET /care-plan/clients/:client_id/new-plan — 作る前の材料の候補と既定（最新が確定なら次の版・下書きなら 409） */
      preview: (clientId: string, params: { plan_type: "tsusho" | "kunren"; base_care_plan_id?: string; facility_id?: string }) => {
        const q = new URLSearchParams({ plan_type: params.plan_type });
        if (params.base_care_plan_id) q.set("base_care_plan_id", params.base_care_plan_id);
        if (params.facility_id) q.set("facility_id", params.facility_id);
        return tx.request<CarePlanNewPlanMaterials>("GET", `/care-plan/clients/${pathParam(clientId, "clientId")}/new-plan?${q.toString()}`);
      },
      /** POST /care-plan/clients/:client_id/new-plan — 材料を選んで計画書の下書きを作る（次の版なら確定の最新版を写す） */
      create: (clientId: string, input: CreateClientCarePlanInput) =>
        tx.request<CreatedClientCarePlan>("POST", `/care-plan/clients/${pathParam(clientId, "clientId")}/new-plan`, input),
    },
    overview: {
      /** GET /care-plan/overview — 利用者のケアプランと計画書の今の版の一覧（認可の範囲・引数なし） */
      list: () => tx.request<CarePlanOverview>("GET", `/care-plan/overview`),
    },
    materials: {
      /** GET /care-plan/materials/:plan_id — 計画書の版の材料・選べる材料・既定の期間（?purpose=plan|evaluation・省略時は plan） */
      get: (planId: string, params?: { purpose?: "plan" | "evaluation" }) => {
        const query = params?.purpose ? `?purpose=${encodeURIComponent(params.purpose)}` : "";
        return tx.request<CarePlanMaterials>("GET", `/care-plan/materials/${pathParam(planId, "planId")}${query}`);
      },
      /** PUT /care-plan/materials/:plan_id — その用途の材料を全部入れ替える（選べる材料に無いものは 400） */
      replace: (planId: string, input: ReplaceCarePlanMaterialsInput) =>
        tx.request<{ count: number }>("PUT", `/care-plan/materials/${pathParam(planId, "planId")}`, input),
    },
    draftSources: {
      /** GET /care-plan/materials/:plan_id/draft-sources — AI の下書きが何を元にしたか（?purpose=plan|evaluation・省略時は plan） */
      get: (planId: string, params?: { purpose?: "plan" | "evaluation" }) => {
        const query = params?.purpose ? `?purpose=${encodeURIComponent(params.purpose)}` : "";
        return tx.request<CarePlanDraftSources>("GET", `/care-plan/materials/${pathParam(planId, "planId")}/draft-sources${query}`);
      },
      /** PUT /care-plan/materials/:plan_id/draft-sources — 下書きを採って保存したあとに、下書きの応答の used を残す（読めない行は skipped に数える） */
      save: (planId: string, input: SaveCarePlanDraftSourcesInput) =>
        tx.request<{ count: number; skipped: number }>("PUT", `/care-plan/materials/${pathParam(planId, "planId")}/draft-sources`, input),
    },
    ocr: {
      analyze: (input: CareplanOcrAnalyzeInput) =>
        tx.request<CareplanAiResult>("POST", "/care-plan/ocr/analyze", input),
    },
  };
}

export function createDayservicePlanNamespace(tx: SdkTransport) {
  return {
    plans: {
      /**
       * 通所介護計画書一覧（clientId / status でフィルタ可）
       * GET /care-plan/dayservice/plans
       */
      list: (params?: { clientId?: string; status?: string; limit?: number; offset?: number }) => {
        const qs = new URLSearchParams();
        if (params?.clientId) qs.set("clientId", params.clientId);
        if (params?.status) qs.set("status", params.status);
        if (params?.limit != null) qs.set("limit", String(params.limit));
        if (params?.offset != null) qs.set("offset", String(params.offset));
        const q = qs.toString();
        return tx.request<DayservicePlanWithDetails[]>("GET", `/care-plan/dayservice/plans${q ? `?${q}` : ""}`);
      },
      /**
       * 通所介護計画書詳細（tsushoplan_details 含む）
       * GET /care-plan/dayservice/plans/:id
       */
      get: (id: string) =>
        tx.request<DayservicePlanWithDetails>("GET", `/care-plan/dayservice/plans/${pathParam(id, "id")}`),
      /**
       * 通所介護計画書作成（care_plans + tsushoplan_details をアトミックに投入）
       * POST /care-plan/dayservice/plans
       */
      create: (input: CreateDayservicePlanInput) =>
        tx.request<DayservicePlanWithDetails>("POST", "/care-plan/dayservice/plans", input),
      /**
       * 通所介護計画書更新
       * PATCH /care-plan/dayservice/plans/:id
       */
      update: (id: string, input: UpdateDayservicePlanInput) =>
        tx.request<DayservicePlanWithDetails>("PATCH", `/care-plan/dayservice/plans/${pathParam(id, "id")}`, input),
      /**
       * ステータス変更（draft / review / approved / active / expired / revised）
       * PATCH /care-plan/dayservice/plans/:id/status
       */
      updateStatus: (id: string, status: UpdateDayservicePlanStatusInput["status"]) =>
        tx.request<DayservicePlanWithDetails>("PATCH", `/care-plan/dayservice/plans/${pathParam(id, "id")}/status`, { status }),
      generateDraft: (id: string) =>
        tx.request<DayservicePlanDraft>("POST", `/care-plan/dayservice/plans/${pathParam(id, "id")}/draft`),
      editWithAi: (id: string, input: FormAiEditInput) =>
        tx.request<FormAiEdit>("POST", `/care-plan/dayservice/plans/${pathParam(id, "id")}/ai-edit`, input),
      revise: (id: string) =>
        tx.request<{ id: string }>("POST", `/care-plan/dayservice/plans/${pathParam(id, "id")}/revise`),
      /**
       * 通所介護計画書の論理削除（法定保存: deleted_at のみ設定）
       * DELETE /care-plan/dayservice/plans/:id
       */
      delete: (id: string) =>
        tx.request<null>("DELETE", `/care-plan/dayservice/plans/${pathParam(id, "id")}`),
      needs: {
        /** GET /care-plan/dayservice/plans/:id/needs */
        list: (id: string) =>
          tx.request<Record<string, unknown>[]>("GET", `/care-plan/dayservice/plans/${pathParam(id, "id")}/needs`),
      },
    },
  };
}

export function createSupportPlanNamespace(tx: SdkTransport) {
  return {
    /** 個別支援計画（casing = camelCase） */
    plans: {
      /** 一覧 GET /care-plan/support/plans */
      list: (params?: ListSupportPlansParams) =>
        tx.request<SupportPlan[]>("GET", `/care-plan/support/plans${buildQueryString(params)}`),
      /** 1 件 GET /care-plan/support/plans/:id */
      get: (id: string) => tx.request<SupportPlan>("GET", `/care-plan/support/plans/${pathParam(id, "id")}`),
      /** 下書きを作る POST /care-plan/support/plans */
      create: (input: CreateSupportPlanInput) =>
        tx.request<{ id: string }>("POST", "/care-plan/support/plans", input),
      /** 部分更新 PATCH /care-plan/support/plans/:id */
      update: (id: string, input: UpdateSupportPlanInput) =>
        tx.request<SupportPlan>("PATCH", `/care-plan/support/plans/${pathParam(id, "id")}`, input),
      /** 確定する PATCH /care-plan/support/plans/:id/status */
      updateStatus: (id: string, status: "approved") =>
        tx.request<{ id: string }>("PATCH", `/care-plan/support/plans/${pathParam(id, "id")}/status`, { status }),
      /** 確定した最新版を写して次の版を作る POST /care-plan/support/plans/:id/revise */
      revise: (id: string) =>
        tx.request<{ id: string }>("POST", `/care-plan/support/plans/${pathParam(id, "id")}/revise`),
      /** 版を削除する（論理削除）DELETE /care-plan/support/plans/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/care-plan/support/plans/${pathParam(id, "id")}`),
    },
  };
}

export function createTrainingPlanNamespace(tx: SdkTransport) {
  return {
    /** plans — 正式 REST resource（/training-plan/plans） */
    plans: {
      /**
       * 個別機能訓練計画書一覧
       * GET /care-plan/training/plans
       */
      list: (params?: ListTrainingPlanDetailsQuery) => {
        const q = params ? new URLSearchParams(
          Object.entries(params)
            .filter(([, v]) => v !== undefined && v !== null)
            .map(([k, v]) => [k, String(v)]),
        ).toString() : "";
        return tx.request<TrainingPlanDetail[]>("GET", `/care-plan/training/plans${q ? `?${q}` : ""}`);
      },
      /**
       * 個別機能訓練計画書単件取得
       * GET /care-plan/training/plans/:id
       */
      get: (id: string) =>
        tx.request<TrainingPlanDetail>("GET", `/care-plan/training/plans/${pathParam(id, "id")}`),
      /**
       * 個別機能訓練計画書登録
       * POST /care-plan/training/plans
       */
      create: (input: CreateTrainingPlanDetailInput) =>
        tx.request<TrainingPlanDetail>("POST", "/care-plan/training/plans", toApiCamel(input as Record<string, unknown>)),
      /**
       * 個別機能訓練計画書更新
       * PATCH /care-plan/training/plans/:id
       */
      update: (id: string, input: UpdateTrainingPlanDetailInput) =>
        tx.request<TrainingPlanDetail>("PATCH", `/care-plan/training/plans/${pathParam(id, "id")}`, toApiCamel(input as Record<string, unknown>)),
      /**
       * ステータス変更
       * PATCH /care-plan/training/plans/:id/status
       */
      updateStatus: (id: string, status: string) =>
        tx.request<TrainingPlanDetail>("PATCH", `/care-plan/training/plans/${pathParam(id, "id")}/status`, { status }),
      generateDraft: (id: string) =>
        tx.request<TrainingPlanDraft>("POST", `/care-plan/training/plans/${pathParam(id, "id")}/draft`),
      editWithAi: (id: string, input: FormAiEditInput) =>
        tx.request<FormAiEdit>("POST", `/care-plan/training/plans/${pathParam(id, "id")}/ai-edit`, input),
      revise: (id: string) =>
        tx.request<{ id: string }>("POST", `/care-plan/training/plans/${pathParam(id, "id")}/revise`),
      /**
       * 個別機能訓練計画書論理削除
       * DELETE /care-plan/training/plans/:id（法定保存: deleted_at のみ設定、物理削除しない）
       */
      delete: (id: string) => tx.request<null>("DELETE", `/care-plan/training/plans/${pathParam(id, "id")}`),
    },
    details: {
      list: (params?: { clientId?: string; carePlanId?: string }) => {
        const q = new URLSearchParams(Object.entries(params ?? {}).filter(([, v]) => v).map(([k, v]) => [k, String(v)])).toString();
        return tx.request<TrainingPlanDetailRecord[]>("GET", `/care-plan/training/details${q ? `?${q}` : ""}`);
      },
      get: (detailId: string) =>
        tx.request<TrainingPlanDetailRecord>("GET", `/care-plan/training/details/${pathParam(detailId, "detailId")}`),
      create: (input: TrainingPlanDetailCreateInput) =>
        tx.request<TrainingPlanDetailRecord>("POST", "/care-plan/training/details", input),
      update: (detailId: string, input: TrainingPlanDetailUpdateInput) =>
        tx.request<TrainingPlanDetailRecord>("PATCH", `/care-plan/training/details/${pathParam(detailId, "detailId")}`, input),
      delete: (detailId: string) =>
        tx.request<void>("DELETE", `/care-plan/training/details/${pathParam(detailId, "detailId")}`),
    },
  };
}

export function createHomecarePlanNamespace(tx: SdkTransport) {
  return {
    plans: {
      /** GET /care-plan/homecare/plans — 一覧（clientId / status / q でフィルタ） */
      list: (params?: ListHomecarePlansQuery) =>
        tx.request<HomecarePlan[]>("GET", `/care-plan/homecare/plans${buildQueryString(params)}`),
      /** GET /care-plan/homecare/plans/:id — 詳細（details + patterns をネスト） */
      get: (id: string) =>
        tx.request<HomecarePlan>("GET", `/care-plan/homecare/plans/${pathParam(id, "id")}`),
      /** POST /care-plan/homecare/plans — 作成（care_plans + details + patterns をアトミック投入） */
      create: (input: CreateHomecarePlanInput) =>
        tx.request<HomecarePlan>("POST", "/care-plan/homecare/plans", input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/homecare/plans/:id — 親 + details 更新 */
      update: (id: string, input: UpdateHomecarePlanInput) =>
        tx.request<HomecarePlan>("PATCH", `/care-plan/homecare/plans/${pathParam(id, "id")}`, input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/homecare/plans/:id/status — 状態遷移 */
      updateStatus: (id: string, status: HomecarePlanStatus) =>
        tx.request<HomecarePlan>("PATCH", `/care-plan/homecare/plans/${pathParam(id, "id")}/status`, { status }),
      /** PUT /care-plan/homecare/plans/:id/patterns — 週間パターン全置換 */
      replacePatterns: (id: string, input: ReplaceHomecarePatternsInput) =>
        tx.request<HomecarePlan>("PUT", `/care-plan/homecare/plans/${pathParam(id, "id")}/patterns`, input as unknown as Record<string, unknown>),
      /** DELETE /care-plan/homecare/plans/:id — 論理削除（法定保存） */
      delete: (id: string) => tx.request<null>("DELETE", `/care-plan/homecare/plans/${pathParam(id, "id")}`),
    },
  };
}

export function createEquipmentPlanNamespace(tx: SdkTransport) {
  return {
    plans: {
      /** GET /care-plan/equipment/plans — 貸与計画一覧（clientId / status / q でフィルタ） */
      list: (params?: ListEquipmentQuery) =>
        tx.request<EquipmentPlan[]>("GET", `/care-plan/equipment/plans${buildQueryString(params)}`),
      /** GET /care-plan/equipment/plans/:id — 詳細（details + 機種明細 items をネスト） */
      get: (id: string) =>
        tx.request<EquipmentPlan>("GET", `/care-plan/equipment/plans/${pathParam(id, "id")}`),
      /** POST /care-plan/equipment/plans */
      create: (input: CreateEquipmentPlanInput) =>
        tx.request<EquipmentPlan>("POST", "/care-plan/equipment/plans", input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/equipment/plans/:id */
      update: (id: string, input: UpdateEquipmentPlanInput) =>
        tx.request<EquipmentPlan>("PATCH", `/care-plan/equipment/plans/${pathParam(id, "id")}`, input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/equipment/plans/:id/status */
      updateStatus: (id: string, status: string) =>
        tx.request<EquipmentPlan>("PATCH", `/care-plan/equipment/plans/${pathParam(id, "id")}/status`, { status }),
      /** PUT /care-plan/equipment/plans/:id/items — 機種明細の全置換 */
      replaceItems: (id: string, input: ReplaceEquipmentPlanItemsInput) =>
        tx.request<EquipmentPlan>("PUT", `/care-plan/equipment/plans/${pathParam(id, "id")}/items`, input as unknown as Record<string, unknown>),
      /** DELETE /care-plan/equipment/plans/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/care-plan/equipment/plans/${pathParam(id, "id")}`),
    },
  };
}

export function createNursingPlanNamespace(tx: SdkTransport) {
  return {
    planAutoFields: (params: NursingPlanAutoFieldsQuery) =>
      tx.request<NursingPlanAutoFields>("GET", `/care-plan/nursing/plan-auto-fields${buildQueryString(params)}`),
    documentCopies: {
      list: (params: ListNursingDocumentCopiesQuery) =>
        tx.request<NursingDocumentCopySummary[]>("GET", `/care-plan/nursing/document-copies${buildQueryString(params)}`),
      downloadPdf: (id: string) =>
        tx.requestBlob("GET", `/care-plan/nursing/document-copies/${pathParam(id, "id")}/pdf`),
    },
    plans: {
      /** GET /care-plan/nursing/plans — 計画書一覧 */
      list: (params?: ListNursingPlansQuery) =>
        tx.request<NursingPlan[]>("GET", `/care-plan/nursing/plans${buildQueryString(params)}`),
      /** GET /care-plan/nursing/plans/:id */
      get: (id: string) => tx.request<NursingPlan>("GET", `/care-plan/nursing/plans/${pathParam(id, "id")}`),
      /** POST /care-plan/nursing/plans */
      create: (input: CreateNursingPlanInput) =>
        tx.request<NursingPlan>("POST", "/care-plan/nursing/plans", input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/nursing/plans/:id */
      update: (id: string, input: UpdateNursingPlanInput) =>
        tx.request<NursingPlan>("PATCH", `/care-plan/nursing/plans/${pathParam(id, "id")}`, input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/nursing/plans/:id/status */
      updateStatus: (id: string, status: string) =>
        tx.request<NursingPlan>("PATCH", `/care-plan/nursing/plans/${pathParam(id, "id")}/status`, { status }),
      /** DELETE /care-plan/nursing/plans/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/care-plan/nursing/plans/${pathParam(id, "id")}`),
      /** GET /care-plan/nursing/plans/:id/forms/houmon_kango_keikakusho — 訪問看護計画書（別紙様式1）を原本の xlsx で出力（宛先は主治医あて・ケアマネあて・本人あて） */
      downloadForm: (id: string, query?: { to?: "doctor" | "care_manager" | "client" }): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/plans/${pathParam(id, "id")}/forms/houmon_kango_keikakusho${buildQueryString(query)}`),
      /** GET /care-plan/nursing/plans/:id/forms/seishinka_houmon_kango_keikakusho — 精神科訪問看護計画書（別紙様式3）を原本の xlsx で出力 */
      downloadPsychiatricForm: (id: string, query?: { to?: "doctor" | "care_manager" }): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/plans/${pathParam(id, "id")}/forms/seishinka_houmon_kango_keikakusho${buildQueryString(query)}`),
      /** GET /care-plan/nursing/plans/:id/printable — 計画書の PDF の本文（宛先は主治医・ケアマネ・利用者・控え） */
      printable: (id: string, input?: ReportPrintQuery) =>
        tx.request<PrintableDocument>("GET", `/care-plan/nursing/plans/${pathParam(id, "id")}/printable${buildQueryString(input)}`),
      /** GET /care-plan/nursing/plans/:id/pdf — 宛先別の計画書 PDF（出力履歴を残す） */
      downloadPdf: (id: string, query?: ReportPrintQuery): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/plans/${pathParam(id, "id")}/pdf${buildQueryString(query)}`),
      /** POST /care-plan/nursing/plans/draft — 保存せず、資料から計画書の文案（目標・課題と支援内容の組。評価は含まない）を返す */
      draft: (input: DraftNursingPlanInput) =>
        tx.request<NursingPlanDraftResult>("POST", "/care-plan/nursing/plans/draft", input as unknown as Record<string, unknown>),
    },
    visitStaffTypes: {
      /** GET /care-plan/nursing/visit-staff-types — 計画書の「訪問予定の職種」の初期値（期間の予定・実績の担当の職種） */
      get: (params: NursingPlanVisitStaffTypesQuery) =>
        tx.request<NursingPlanVisitStaffTypes>("GET", `/care-plan/nursing/visit-staff-types${buildQueryString(params)}`),
    },
    pressureUlcerPlans: {
      /** GET /care-plan/nursing/pressure-ulcer-plans — 褥瘡計画書の一覧 */
      list: (query: { clientId: string }) =>
        tx.request<NursingPressureUlcerPlan[]>("GET", `/care-plan/nursing/pressure-ulcer-plans${buildQueryString(query)}`),
      /** GET /care-plan/nursing/pressure-ulcer-plans/draft — 褥瘡計画書の初期値（保存しない） */
      draft: (query: { clientId: string; facilityId: string }) =>
        tx.request<NursingPressureUlcerDraft>("GET", `/care-plan/nursing/pressure-ulcer-plans/draft${buildQueryString(query)}`),
      /** GET /care-plan/nursing/pressure-ulcer-plans/:id — 褥瘡計画書の1 件 */
      get: (id: string) =>
        tx.request<NursingPressureUlcerPlan>("GET", `/care-plan/nursing/pressure-ulcer-plans/${pathParam(id, "id")}`),
      /** POST /care-plan/nursing/pressure-ulcer-plans — 褥瘡計画書の下書きで作る */
      create: (input: CreateNursingPressureUlcerPlanInput) =>
        tx.request<NursingPressureUlcerPlan>("POST", `/care-plan/nursing/pressure-ulcer-plans`, input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/nursing/pressure-ulcer-plans/:id — 褥瘡計画書の下書きを直す */
      update: (id: string, input: UpdateNursingPressureUlcerPlanInput) =>
        tx.request<NursingPressureUlcerPlan>("PATCH", `/care-plan/nursing/pressure-ulcer-plans/${pathParam(id, "id")}`, input as unknown as Record<string, unknown>),
      /** POST /care-plan/nursing/pressure-ulcer-plans/:id/confirm — 褥瘡計画書の確定する */
      confirm: (id: string, input: { expectedUpdatedAt: string }) =>
        tx.request<NursingPressureUlcerPlan>("POST", `/care-plan/nursing/pressure-ulcer-plans/${pathParam(id, "id")}/confirm`, input),
      /** POST /care-plan/nursing/pressure-ulcer-plans/:id/unconfirm — 褥瘡計画書の確定を取り消す */
      unconfirm: (id: string, input: { expectedUpdatedAt: string }) =>
        tx.request<NursingPressureUlcerPlan>("POST", `/care-plan/nursing/pressure-ulcer-plans/${pathParam(id, "id")}/unconfirm`, input),
      /** DELETE /care-plan/nursing/pressure-ulcer-plans/:id — 褥瘡計画書の下書きを削除 */
      delete: (id: string, input: { expectedUpdatedAt: string }) =>
        tx.request<NursingPressureUlcerPlan>("DELETE", `/care-plan/nursing/pressure-ulcer-plans/${pathParam(id, "id")}${buildQueryString(input)}`),
      /** GET /care-plan/nursing/pressure-ulcer-plans/:id/printable — 褥瘡計画書のPDF の本文 */
      printable: (id: string, query?: ReportPrintQuery) =>
        tx.request<PrintableDocument>("GET", `/care-plan/nursing/pressure-ulcer-plans/${pathParam(id, "id")}/printable${buildQueryString(query)}`),
      /** GET /care-plan/nursing/pressure-ulcer-plans/:id/pdf — 褥瘡計画書のPDF */
      downloadPdf: (id: string, query?: ReportPrintQuery): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/pressure-ulcer-plans/${pathParam(id, "id")}/pdf${buildQueryString(query)}`),
      /** GET /care-plan/nursing/pressure-ulcer-plans/:id/forms/jokuso_kango_keikakusho — 褥瘡計画書の参考様式の xlsx */
      downloadForm: (id: string, query?: ReportPrintQuery): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/pressure-ulcer-plans/${pathParam(id, "id")}/forms/jokuso_kango_keikakusho${buildQueryString(query)}`),
    },
    informationProvisions: {
      list: (input: InformationProvisionQuery) =>
        tx.request<NursingInformationProvision[]>("GET", `/care-plan/nursing/information-provisions${buildQueryString(input)}`),
      get: (id: string) =>
        tx.request<NursingInformationProvision>("GET", `/care-plan/nursing/information-provisions/${pathParam(id, "id")}`),
      draft: (input: InformationProvisionDraftQuery) =>
        tx.request<Record<string, unknown>>("GET", `/care-plan/nursing/information-provisions/draft${buildQueryString(input)}`),
      suggest: (input: NursingInformationMemo) =>
        tx.request<Record<string, string>>("POST", `/care-plan/nursing/information-provisions/suggest`, input),
      create: (input: CreateNursingInformationProvisionInput) =>
        tx.request<NursingInformationProvision>("POST", `/care-plan/nursing/information-provisions`, input),
      update: (id: string, input: UpdateNursingInformationProvisionInput) =>
        tx.request<NursingInformationProvision>("PATCH", `/care-plan/nursing/information-provisions/${pathParam(id, "id")}`, input),
      provide: (id: string, input: InformationProvisionTransitionInput) =>
        tx.request<NursingInformationProvision>("POST", `/care-plan/nursing/information-provisions/${pathParam(id, "id")}/provide`, input),
      unprovide: (id: string, input: InformationProvisionTransitionInput) =>
        tx.request<NursingInformationProvision>("POST", `/care-plan/nursing/information-provisions/${pathParam(id, "id")}/unprovide`, input),
      delete: (id: string, input: InformationProvisionTransitionInput) =>
        tx.request<NursingInformationProvision>("DELETE", `/care-plan/nursing/information-provisions/${pathParam(id, "id")}${buildQueryString(input)}`),
      printable: (id: string) =>
        tx.request<PrintableDocument>("GET", `/care-plan/nursing/information-provisions/${pathParam(id, "id")}/printable`),
      downloadPdf: (id: string): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/information-provisions/${pathParam(id, "id")}/pdf`),
      downloadForm: (id: string, formId: string): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/information-provisions/${pathParam(id, "id")}/forms/${pathParam(formId, "formId")}`),
    },
    reports: {
      photos: {
        list: (id: string) =>
          tx.request<NursingReportPhoto[]>("GET", `/care-plan/nursing/reports/${pathParam(id, "id")}/photos`),
        attach: (id: string, input: AttachNursingReportPhotoBody) =>
          tx.request<{ documentId: string }>("POST", `/care-plan/nursing/reports/${pathParam(id, "id")}/photos`, input),
        detach: (id: string, position: 1 | 2) =>
          tx.request<null>("DELETE", `/care-plan/nursing/reports/${pathParam(id, "id")}/photos/${position}`),
      },
      quoteSources: (id: string) =>
        tx.request<NursingReportQuoteSources>("GET", `/care-plan/nursing/reports/${pathParam(id, "id")}/quote-sources`),
      printable: (id: string, input?: ReportPrintQuery) =>
        tx.request<PrintableDocument>("GET", `/care-plan/nursing/reports/${pathParam(id, "id")}/printable${buildQueryString(input)}`),
      /** GET /care-plan/nursing/reports — 月次報告書一覧 */
      list: (params?: ListNursingPlansQuery) =>
        tx.request<NursingReport[]>("GET", `/care-plan/nursing/reports${buildQueryString(params)}`),
      /** GET /care-plan/nursing/reports/statuses — 月ごとの利用者別の報告書の進み具合（段階・次の 1 手・止まっている確認事項） */
      listStatuses: (params: ListNursingReportStatusesQuery) =>
        tx.request<NursingReportStatusRow[]>("GET", `/care-plan/nursing/reports/statuses${buildQueryString(params)}`),
      draft: (params: Record<string, unknown>) =>
        tx.request<NursingReportDraft>("GET", `/care-plan/nursing/reports/draft${buildQueryString(params)}`),
      /** GET /care-plan/nursing/reports/:id */
      get: (id: string) =>
        tx.request<NursingReport>("GET", `/care-plan/nursing/reports/${pathParam(id, "id")}`),
      /** POST /care-plan/nursing/reports */
      create: (input: CreateNursingReportInput) =>
        tx.request<NursingReport>("POST", "/care-plan/nursing/reports", input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/nursing/reports/:id（issued・確認済みは編集不可） */
      update: (id: string, input: UpdateNursingReportInput) =>
        tx.request<NursingReport>("PATCH", `/care-plan/nursing/reports/${pathParam(id, "id")}`, input as unknown as Record<string, unknown>),
      /** GET /care-plan/nursing/reports/:id/revisions — 訂正前の版の写し（送った版。読むだけ） */
      listRevisions: (id: string) =>
        tx.request<NursingReportRevision[]>("GET", `/care-plan/nursing/reports/${pathParam(id, "id")}/revisions`),
      /** POST /care-plan/nursing/reports/from-sources — 下書きを作成（保険の区分・報告書の種類を指定可能。材料 + AI の文案・aiFailed つき） */
      createFromSources: (input: CreateNursingReportFromSourcesInput) =>
        tx.request<NursingReportWithAiStatus>("POST", "/care-plan/nursing/reports/from-sources", input as unknown as Record<string, unknown>),
      /** POST /care-plan/nursing/reports/:id/regenerate — AI の文案を作り直す（下書きの間だけ。input を省くと manual の欄は上書きしない・input.fields で選んだ欄を input.memo を入れて書き直す） */
      regenerate: (id: string, input?: RegenerateNursingReportDraftInput) =>
        tx.request<NursingReportWithAiStatus>("POST", `/care-plan/nursing/reports/${pathParam(id, "id")}/regenerate`, (input ?? {}) as unknown as Record<string, unknown>),
      /** PATCH /care-plan/nursing/reports/:id/review — 確認済みにする（下書きだけ） */
      review: (id: string) =>
        tx.request<NursingReport>("PATCH", `/care-plan/nursing/reports/${pathParam(id, "id")}/review`),
      /** PATCH /care-plan/nursing/reports/:id/unreview — 確認を取り消して下書きに戻す */
      unreview: (id: string) =>
        tx.request<NursingReport>("PATCH", `/care-plan/nursing/reports/${pathParam(id, "id")}/unreview`),
      /** PATCH /care-plan/nursing/reports/:id/sent — 送付済みにする（発行済みだけ・宛先 1 つずつ） */
      markSent: (id: string, input: MarkNursingReportSentInput) =>
        tx.request<NursingReport>("PATCH", `/care-plan/nursing/reports/${pathParam(id, "id")}/sent`, input as unknown as Record<string, unknown>),
      /** GET /care-plan/nursing/reports/:id/pdf — 宛先別の報告書 PDF */
      downloadPdf: (id: string, query?: { to?: "doctor" | "care_manager" }): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/reports/${pathParam(id, "id")}/pdf${buildQueryString(query)}`),
      /** GET /care-plan/nursing/reports/:id/forms/houmon_kango_houkokusho — 訪問看護報告書（別紙様式2）を原本の xlsx で出力（段階は問わない） */
      downloadForm: (id: string): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/reports/${pathParam(id, "id")}/forms/houmon_kango_houkokusho`),
      /** PATCH /care-plan/nursing/reports/:id/unissue — 発行を取り消す（まだどこにも送っていないときだけ） */
      unissue: (id: string) =>
        tx.request<NursingReport>("PATCH", `/care-plan/nursing/reports/${pathParam(id, "id")}/unissue`),
      /** PATCH /care-plan/nursing/reports/:id/revise — 訂正版を作る（どちらかに送付済みのときだけ） */
      revise: (id: string) =>
        tx.request<NursingReport>("PATCH", `/care-plan/nursing/reports/${pathParam(id, "id")}/revise`),
      /** PATCH /care-plan/nursing/reports/:id/issue — 報告書を発行（凍結。確認済みで止まる確認事項が無いときだけ） */
      issue: (id: string) =>
        tx.request<NursingReport>("PATCH", `/care-plan/nursing/reports/${pathParam(id, "id")}/issue`),
      /** DELETE /care-plan/nursing/reports/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/care-plan/nursing/reports/${pathParam(id, "id")}`),
    },
    intakeRecords: {
      /** POST /care-plan/nursing/intake-records/draft — 保存せず、資料から文案を返す */
      draft: (input: DraftNursingIntakeInput) =>
        tx.request<NursingIntakeDraftResult>("POST", "/care-plan/nursing/intake-records/draft", input as unknown as Record<string, unknown>),
      /** GET /care-plan/nursing/intake-records — 記録書Ⅰ一覧 */
      list: (params?: ListNursingPlansQuery) =>
        tx.request<NursingIntakeRecord[]>("GET", `/care-plan/nursing/intake-records${buildQueryString(params)}`),
      /** GET /care-plan/nursing/intake-records/:id */
      get: (id: string) =>
        tx.request<NursingIntakeRecord>("GET", `/care-plan/nursing/intake-records/${pathParam(id, "id")}`),
      /** POST /care-plan/nursing/intake-records */
      create: (input: CreateNursingIntakeInput) =>
        tx.request<NursingIntakeRecord>("POST", "/care-plan/nursing/intake-records", input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/nursing/intake-records/:id */
      update: (id: string, input: UpdateNursingIntakeInput) =>
        tx.request<NursingIntakeRecord>("PATCH", `/care-plan/nursing/intake-records/${pathParam(id, "id")}`, input as unknown as Record<string, unknown>),
      /** DELETE /care-plan/nursing/intake-records/:id */
      delete: (id: string) =>
        tx.request<null>("DELETE", `/care-plan/nursing/intake-records/${pathParam(id, "id")}`),
      /** GET /care-plan/nursing/intake-records/:id/forms/houmon_kango_kirokusho_1 — 訪問看護記録書Ⅰ（No.1・No.2）を原本の xlsx で出力 */
      downloadForm: (id: string): Promise<Blob> =>
        tx.requestBlob("GET", `/care-plan/nursing/intake-records/${pathParam(id, "id")}/forms/houmon_kango_kirokusho_1`),
    },
  };
}

export function createRehabPlanNamespace(tx: SdkTransport) {
  return {
    plans: {
      /** GET /care-plan/rehab/plans — 計画書一覧 */
      list: (params?: ListRehabPlansQuery) =>
        tx.request<RehabPlan[]>("GET", `/care-plan/rehab/plans${buildQueryString(params)}`),
      /** GET /care-plan/rehab/plans/:id（会議・評価・医師指示をネスト） */
      get: (id: string) => tx.request<RehabPlan>("GET", `/care-plan/rehab/plans/${pathParam(id, "id")}`),
      /** POST /care-plan/rehab/plans */
      create: (input: CreateRehabPlanInput) =>
        tx.request<RehabPlan>("POST", "/care-plan/rehab/plans", input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/rehab/plans/:id */
      update: (id: string, input: UpdateRehabPlanInput) =>
        tx.request<RehabPlan>("PATCH", `/care-plan/rehab/plans/${pathParam(id, "id")}`, input as unknown as Record<string, unknown>),
      /** PATCH /care-plan/rehab/plans/:id/status */
      updateStatus: (id: string, status: string) =>
        tx.request<RehabPlan>("PATCH", `/care-plan/rehab/plans/${pathParam(id, "id")}/status`, { status }),
      /** DELETE /care-plan/rehab/plans/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/care-plan/rehab/plans/${pathParam(id, "id")}`),
      /** POST /care-plan/rehab/plans/:id/conferences — リハ会議を追加 */
      addConference: (id: string, input: CreateRehabConferenceInput) =>
        tx.request<RehabConference>("POST", `/care-plan/rehab/plans/${pathParam(id, "id")}/conferences`, input as unknown as Record<string, unknown>),
      /** POST /care-plan/rehab/plans/:id/assessments — 経時評価を追加 */
      addAssessment: (id: string, input: CreateRehabAssessmentInput) =>
        tx.request<RehabAssessment>("POST", `/care-plan/rehab/plans/${pathParam(id, "id")}/assessments`, input as unknown as Record<string, unknown>),
      /** POST /care-plan/rehab/plans/:id/doctor-instructions — 医師の詳細指示を追加 */
      addDoctorInstruction: (id: string, input: CreateRehabDoctorInstructionInput) =>
        tx.request<RehabDoctorInstruction>("POST", `/care-plan/rehab/plans/${pathParam(id, "id")}/doctor-instructions`, input as unknown as Record<string, unknown>),
    },
    conferences: {
      /** PATCH /care-plan/rehab/conferences/:confId */
      update: (confId: string, input: UpdateRehabConferenceInput) =>
        tx.request<RehabConference>("PATCH", `/care-plan/rehab/conferences/${pathParam(confId, "confId")}`, input as unknown as Record<string, unknown>),
      /** DELETE /care-plan/rehab/conferences/:confId */
      delete: (confId: string) =>
        tx.request<null>("DELETE", `/care-plan/rehab/conferences/${pathParam(confId, "confId")}`),
    },
    assessments: {
      /** PATCH /care-plan/rehab/assessments/:assessId */
      update: (assessId: string, input: UpdateRehabAssessmentInput) =>
        tx.request<RehabAssessment>("PATCH", `/care-plan/rehab/assessments/${pathParam(assessId, "assessId")}`, input as unknown as Record<string, unknown>),
      /** DELETE /care-plan/rehab/assessments/:assessId */
      delete: (assessId: string) =>
        tx.request<null>("DELETE", `/care-plan/rehab/assessments/${pathParam(assessId, "assessId")}`),
    },
    doctorInstructions: {
      /** PATCH /care-plan/rehab/doctor-instructions/:diId */
      update: (diId: string, input: UpdateRehabDoctorInstructionInput) =>
        tx.request<RehabDoctorInstruction>("PATCH", `/care-plan/rehab/doctor-instructions/${pathParam(diId, "diId")}`, input as unknown as Record<string, unknown>),
      /** DELETE /care-plan/rehab/doctor-instructions/:diId */
      delete: (diId: string) =>
        tx.request<null>("DELETE", `/care-plan/rehab/doctor-instructions/${pathParam(diId, "diId")}`),
    },
  };
}

export function createPdfNamespace(tx: SdkTransport) {
  return {
    /**
     * ケアプラン PDF のダウンロード URL を生成する（fetch 不要、URL のみ）。
     * mobile では `<a href={url} download>` や WKWebView ナビゲーションで利用、
     * 認証ヘッダ込みで取得したい場合は `download()` を使う。
     */
    getDownloadUrl: (params: {
      type: string;
      planId: string;
      mode: "careplan";
    }): string => {
      const qs = new URLSearchParams();
      qs.set("type", params.type);
      qs.set("planId", params.planId);
      qs.set("mode", params.mode);
      return `${tx.getBaseUrl()}/care-plan/pdf?${qs.toString()}`;
    },
    /**
     * ケアプラン PDF を Blob として直接取得する（認証ヘッダ自動付与）。
     */
    download: (params: {
      type: string;
      planId: string;
      mode: "careplan";
    }): Promise<Blob> => {
      const qs = new URLSearchParams();
      qs.set("type", params.type);
      qs.set("planId", params.planId);
      qs.set("mode", params.mode);
      return tx.requestBlob("GET", `/care-plan/pdf?${qs.toString()}`);
    },
  };
}
