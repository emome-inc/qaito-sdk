
import type {
  Assessment,
  AssessmentAdl,
  AssessmentClient,
  AssessmentDetail,
  AssessmentEvaluationFacilities,
  AssessmentOcrAnalyzeInput,
  AssessmentOcrAnalyzeResult,
  AssessmentScore,
  BarthelUpdateInput,
  BasicChecklist,
  CopyKyotakuAssessmentInput,
  CreateAssessmentInput,
  CreateAssessmentScoreInput,
  CreateBasicChecklistInput,
  CreateInterestChecklistInput,
  CreateKyotakuAssessmentInput,
  CreateLifeFunctionChecklistInput,
  CreateLifeSubmissionInput,
  CreateRecordingInput,
  InterestChecklist,
  KyotakuAssessment,
  KyotakuAssessmentMaterials,
  LifeFunctionChecklist,
  LifeSubmission,
  Recording,
  UpdateAssessmentInput,
  UpdateAssessmentScoreInput,
  UpdateBasicChecklistInput,
  UpdateInterestChecklistInput,
  UpdateKyotakuAssessmentInput,
  UpdateLifeFunctionChecklistInput,
  UpdateLifeSubmissionInput,
  UploadUrlResponse,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createAssessmentNamespace(tx: SdkTransport) {
  return {
    clients: {
      /** GET /assessment/clients — 見える範囲の利用者と、それぞれの最新のアセスメント実施日（未実施は null） */
      list: () => tx.request<AssessmentClient[]>("GET", "/assessment/clients"),
    },
    evaluationFacilities: {
      /** GET /assessment/clients/:client_id/evaluation-facilities — 評価・LIFE の記録が在る事業所の ID と、事業所の印の無い記録が在るか */
      get: (clientId: string) =>
        tx.request<AssessmentEvaluationFacilities>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/evaluation-facilities`),
    },
    assessments: {
      list: (clientId: string) =>
        tx.request<Assessment[]>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/assessments`),
      get: (clientId: string, id: string) =>
        tx.request<AssessmentDetail>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/assessments/${pathParam(id, "id")}`),
      create: (clientId: string, input: CreateAssessmentInput) =>
        tx.request<AssessmentDetail>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/assessments`, input),
      update: (clientId: string, id: string, input: UpdateAssessmentInput) =>
        tx.request<AssessmentDetail>("PATCH", `/assessment/clients/${pathParam(clientId, "clientId")}/assessments/${pathParam(id, "id")}`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/assessment/clients/${pathParam(clientId, "clientId")}/assessments/${pathParam(id, "id")}`),
      compare: (clientId: string, id1: string, id2: string) =>
        tx.request<AssessmentDetail[]>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/assessments/compare?ids=${encodeURIComponent(id1)},${encodeURIComponent(id2)}`),
    },
    adl: {
      get: (clientId: string, id: string) =>
        tx.request<AssessmentAdl>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/assessments/${pathParam(id, "id")}/adl`),
    },
    basicChecklists: {
      /** GET /assessment/clients/:client_id/basic-checklists — 一覧（?facility_id= で事業所の印で絞る・none なら印の無い行だけ） */
      list: (clientId: string, query?: { facility_id?: string }) =>
        tx.request<BasicChecklist[]>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/basic-checklists${buildQueryString(query)}`),
      get: (clientId: string, id: string) =>
        tx.request<BasicChecklist>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/basic-checklists/${pathParam(id, "id")}`),
      create: (clientId: string, input: CreateBasicChecklistInput) =>
        tx.request<BasicChecklist>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/basic-checklists`, input),
      update: (clientId: string, id: string, input: UpdateBasicChecklistInput) =>
        tx.request<BasicChecklist>("PATCH", `/assessment/clients/${pathParam(clientId, "clientId")}/basic-checklists/${pathParam(id, "id")}`, input),
    },
    interestChecklists: {
      /** GET /assessment/clients/:client_id/interest-checklists — 一覧（?facility_id= で事業所の印で絞る・none なら印の無い行だけ） */
      list: (clientId: string, query?: { facility_id?: string }) =>
        tx.request<InterestChecklist[]>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/interest-checklists${buildQueryString(query)}`),
      get: (clientId: string, id: string) =>
        tx.request<InterestChecklist>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/interest-checklists/${pathParam(id, "id")}`),
      create: (clientId: string, input: CreateInterestChecklistInput) =>
        tx.request<InterestChecklist>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/interest-checklists`, input),
      update: (clientId: string, id: string, input: UpdateInterestChecklistInput) =>
        tx.request<InterestChecklist>("PATCH", `/assessment/clients/${pathParam(clientId, "clientId")}/interest-checklists/${pathParam(id, "id")}`, input),
    },
    lifeFunctionChecklists: {
      /** GET /assessment/clients/:client_id/life-function-checklists — 一覧（?facility_id= で事業所の印で絞る・none なら印の無い行だけ） */
      list: (clientId: string, query?: { facility_id?: string }) =>
        tx.request<LifeFunctionChecklist[]>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/life-function-checklists${buildQueryString(query)}`),
      get: (clientId: string, id: string) =>
        tx.request<LifeFunctionChecklist>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/life-function-checklists/${pathParam(id, "id")}`),
      create: (clientId: string, input: CreateLifeFunctionChecklistInput) =>
        tx.request<LifeFunctionChecklist>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/life-function-checklists`, input),
      update: (clientId: string, id: string, input: UpdateLifeFunctionChecklistInput) =>
        tx.request<LifeFunctionChecklist>("PATCH", `/assessment/clients/${pathParam(clientId, "clientId")}/life-function-checklists/${pathParam(id, "id")}`, input),
    },
    recordings: {
      /** POST /assessment/clients/:client_id/recordings/upload-url — 録音の presigned PUT URL（sha256 = ファイルの SHA-256 の base64。置き場は Object Lock なので、渡すと署名したヘッダーに入り、PUT には同じ値の x-amz-checksum-sha256 を付ける。無いと PUT が断られる） */
      getUploadUrl: (clientId: string, input: { filename: string; content_type: string; size_bytes: number; sha256?: string }) =>
        tx.request<UploadUrlResponse>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/recordings/upload-url`, input),
      create: (clientId: string, input: CreateRecordingInput) =>
        tx.request<Recording>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/recordings`, input),
      list: (clientId: string) =>
        tx.request<Recording[]>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/recordings`),
      /** GET /assessment/recordings — 組織全体の録音（利用者をまたぐ・新しい順に 100 件・利用者名つき） */
      listAll: () => tx.request<Recording[]>("GET", "/assessment/recordings"),
      get: (clientId: string, id: string) =>
        tx.request<Recording>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/recordings/${pathParam(id, "id")}`),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/assessment/clients/${pathParam(clientId, "clientId")}/recordings/${pathParam(id, "id")}`),
      getPlaybackUrl: (clientId: string, id: string) =>
        tx.request<{ url: string }>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/recordings/${pathParam(id, "id")}/playback-url`),
      transcribe: (clientId: string, id: string) =>
        tx.request<Recording>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/recordings/${pathParam(id, "id")}/transcribe`),
      summarize: (clientId: string, id: string) =>
        tx.request<Recording>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/recordings/${pathParam(id, "id")}/summarize`),
      link: (clientId: string, id: string, assessmentId: string) =>
        tx.request<Recording>("PATCH", `/assessment/clients/${pathParam(clientId, "clientId")}/recordings/${pathParam(id, "id")}/link`, { assessment_id: assessmentId }),
    },
    ocr: {
      analyze: (input: AssessmentOcrAnalyzeInput): Promise<AssessmentOcrAnalyzeResult> =>
        tx.request<AssessmentOcrAnalyzeResult>("POST", "/assessment/ocr/analyze", input),
    },
    lifeSubmissions: {
      list: (clientId: string, params?: { life_form_code?: string; submission_type?: string; status?: string }) => {
        const qs = params ? "?" + new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<string, string>).toString() : "";
        return tx.request<LifeSubmission[]>("GET", `/assessment/clients/${clientId}/life-submissions${qs}`);
      },
      get: (clientId: string, id: string) =>
        tx.request<LifeSubmission>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/life-submissions/${pathParam(id, "id")}`),
      create: (clientId: string, input: CreateLifeSubmissionInput) =>
        tx.request<LifeSubmission>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/life-submissions`, input),
      update: (clientId: string, id: string, input: UpdateLifeSubmissionInput) =>
        tx.request<LifeSubmission>("PATCH", `/assessment/clients/${pathParam(clientId, "clientId")}/life-submissions/${pathParam(id, "id")}`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/assessment/clients/${pathParam(clientId, "clientId")}/life-submissions/${pathParam(id, "id")}`),
    },
    assessmentScores: {
      list: (clientId: string, params?: { score_type?: string; life_form_code?: string }) => {
        const qs = params ? "?" + new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<string, string>).toString() : "";
        return tx.request<AssessmentScore[]>("GET", `/assessment/clients/${clientId}/assessment-scores${qs}`);
      },
      get: (clientId: string, id: string) =>
        tx.request<AssessmentScore>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/assessment-scores/${pathParam(id, "id")}`),
      create: (clientId: string, input: CreateAssessmentScoreInput) =>
        tx.request<AssessmentScore>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/assessment-scores`, input),
      update: (clientId: string, id: string, input: UpdateAssessmentScoreInput) =>
        tx.request<AssessmentScore>("PATCH", `/assessment/clients/${pathParam(clientId, "clientId")}/assessment-scores/${pathParam(id, "id")}`, input),
      delete: (clientId: string, id: string) =>
        tx.request<void>("DELETE", `/assessment/clients/${pathParam(clientId, "clientId")}/assessment-scores/${pathParam(id, "id")}`),
    },
    barthel: {
      update: (clientId: string, assessmentId: string, input: BarthelUpdateInput) =>
        tx.request<AssessmentAdl>("PATCH", `/assessment/clients/${pathParam(clientId, "clientId")}/assessments/${pathParam(assessmentId, "assessmentId")}/adl/barthel`, input),
    },
    kyotakuAssessments: {
      /** GET /assessment/clients/:client_id/kyotaku-assessments — 居宅のアセスメント（23 項目）の版（実施日の新しい順） */
      list: (clientId: string) =>
        tx.request<KyotakuAssessment[]>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/kyotaku-assessments`),
      /** GET /assessment/clients/:client_id/kyotaku-materials — アセスメントの材料（通所・訪問看護の記録・読めるものだけ） */
      materials: (clientId: string) =>
        tx.request<KyotakuAssessmentMaterials>("GET", `/assessment/clients/${pathParam(clientId, "clientId")}/kyotaku-materials`),
      /** POST /assessment/clients/:client_id/kyotaku-assessments — 下書きを作る */
      create: (clientId: string, input: CreateKyotakuAssessmentInput) =>
        tx.request<KyotakuAssessment>("POST", `/assessment/clients/${pathParam(clientId, "clientId")}/kyotaku-assessments`, input),
      /** GET /assessment/kyotaku-assessments/:id — 1 件 */
      get: (id: string) =>
        tx.request<KyotakuAssessment>("GET", `/assessment/kyotaku-assessments/${pathParam(id, "id")}`),
      /** PATCH /assessment/kyotaku-assessments/:id — 直す（下書きだけ・status: done で完了） */
      update: (id: string, input: UpdateKyotakuAssessmentInput) =>
        tx.request<KyotakuAssessment>("PATCH", `/assessment/kyotaku-assessments/${pathParam(id, "id")}`, input),
      /** POST /assessment/kyotaku-assessments/:id/copy — 前の版を写した下書きを作る */
      copy: (id: string, input: CopyKyotakuAssessmentInput) =>
        tx.request<KyotakuAssessment>("POST", `/assessment/kyotaku-assessments/${pathParam(id, "id")}/copy`, input),
      /** POST /assessment/assessments/:id/kyotaku-draft — 今のアセスメントの 1 件から下書きを作る（対応が付く項目だけ） */
      fromLegacy: (assessmentId: string, input: CopyKyotakuAssessmentInput) =>
        tx.request<KyotakuAssessment>("POST", `/assessment/assessments/${pathParam(assessmentId, "assessmentId")}/kyotaku-draft`, input),
      /** DELETE /assessment/kyotaku-assessments/:id — 論理削除 */
      delete: (id: string) =>
        tx.request<null>("DELETE", `/assessment/kyotaku-assessments/${pathParam(id, "id")}`),
    },
  };
}
