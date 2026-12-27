
import type {
  ApplyNursingFileReadingInput,
  AttachNursingVisitRecordFileInput,
  CountNursingProgressNoteUnreadQuery,
  CountNursingProgressNotesQuery,
  CreateNursingProgressNoteCommentInput,
  CreateNursingProgressNoteEmergencyVisitInput,
  CreateNursingProgressNoteInput,
  CreateNursingUnplannedVisitInput,
  CreateNursingVisitRecordInput,
  GetNursingHomeQuery,
  ListNursingAiDraftsQuery,
  ListNursingNoticesQuery,
  ListNursingOncallProcessesQuery,
  ListNursingProgressNotesQuery,
  ListNursingRosterQuery,
  ListNursingVisitRecordStatusesQuery,
  ListNursingVisitRecordingsQuery,
  ListNursingVisitRecordsQuery,
  NursingAiDrafts,
  NursingBulkPrintCandidate,
  NursingBulkPrintCandidatesQuery,
  NursingClientSummary,
  NursingClientSummaryInput,
  NursingFileApplied,
  NursingFileReading,
  NursingHome,
  NursingNotices,
  NursingOncallProcesses,
  NursingProgressNote,
  NursingProgressNoteComment,
  NursingProgressNoteCounts,
  NursingProgressNoteDetail,
  NursingProgressNoteEmergencyVisitResult,
  NursingProgressNoteSaved,
  NursingProgressNoteUnreadCount,
  NursingRecordingTranscript,
  NursingRehabChecks,
  NursingRehabChecksParams,
  NursingRoster,
  NursingUnplannedVisit,
  NursingVisitRecord,
  NursingVisitRecordDetail,
  NursingVisitRecordStatus,
  NursingVisitRecordingDraft,
  NursingVisitRecordingRegistration,
  NursingVisitRecordings,
  NursingVisitRemoval,
  NursingVisitRemovalOptions,
  NursingVisitSaveResult,
  PreviousNursingVisitRecord,
  ReadNursingClientFilesInput,
  ReassignNursingRecordInput,
  ReassignedNursingRecord,
  RegisterNursingVisitRecordingFromDriveInput,
  RegisterNursingVisitRecordingFromRecordingInput,
  RemoveNursingVisitInput,
  RenderNursingBulkPrintRequest,
  SaveNursingVisitRecordInput,
  SetNursingProgressNoteFavoriteInput,
  UpdateNursingProgressNoteInput,
  UpdateNursingVisitRecordInput,
  UpdateSaveNursingVisitRecordInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createNursingNamespace(tx: SdkTransport) {
  return {
    notices: {
      list: (query: ListNursingNoticesQuery) =>
        tx.request<NursingNotices>("GET", `/nursing/notices${buildQueryString(query)}`),
    },
    fileReadings: {
      read: (clientId: string, input: ReadNursingClientFilesInput) =>
        tx.request<NursingFileReading>("POST", `/nursing/clients/${pathParam(clientId, "clientId")}/file-readings`, input),
      apply: (clientId: string, input: ApplyNursingFileReadingInput) =>
        tx.request<NursingFileApplied>("POST", `/nursing/clients/${pathParam(clientId, "clientId")}/file-readings/apply`, input),
    },
    visitCalendar: {
      /** GET /nursing/visit-calendar/clients/:clientId/forms/houmon_kango_calendar — 訪問カレンダーを xlsx で出力（型紙が無い環境は 404） */
      downloadForm: (clientId: string, query: { facilityId: string; month: string }): Promise<Blob> =>
        tx.requestBlob("GET", `/nursing/visit-calendar/clients/${pathParam(clientId, "clientId")}/forms/houmon_kango_calendar${buildQueryString(query)}`),
      /** GET /nursing/visit-calendar/clients/:clientId/pdf — 訪問カレンダーを PDF（A4 横）で出力。month は YYYY-MM */
      downloadPdf: (clientId: string, query: { facilityId: string; month: string }): Promise<Blob> =>
        tx.requestBlob("GET", `/nursing/visit-calendar/clients/${pathParam(clientId, "clientId")}/pdf${buildQueryString(query)}`),
    },
    /** 訪問看護記録書Ⅱ（nursing_visit_records・確認したバイタル / 書類・様式の出力・バイタルとの一括保存） */
    visitRecords: {
      previous: (clientId: string, visitId: string) =>
        tx.request<PreviousNursingVisitRecord | null>("GET", `/nursing/visit-records/previous${buildQueryString({clientId,visitId})}`),
      list: (clientId: string, params?: ListNursingVisitRecordsQuery) =>
        tx.request<NursingVisitRecord[]>("GET", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}${buildQueryString(params)}`),
      get: (clientId: string, id: string) =>
        tx.request<NursingVisitRecordDetail>("GET", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}/${pathParam(id, "id")}`),
      create: (clientId: string, input: CreateNursingVisitRecordInput) =>
        tx.request<NursingVisitRecord>("POST", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}`, input as unknown as Record<string, unknown>),
      update: (clientId: string, id: string, input: UpdateNursingVisitRecordInput) =>
        tx.request<NursingVisitRecord>("PATCH", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}/${pathParam(id, "id")}`, input as unknown as Record<string, unknown>),
      delete: (clientId: string, id: string) =>
        tx.request<null>("DELETE", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}/${pathParam(id, "id")}`),
      /** GET /nursing/visit-records/clients/:clientId/:id/forms/houmon_kango_kirokusho_2 — 訪問看護記録書Ⅱを xlsx で出力（様式は画面の印刷と同じ枠） */
      downloadForm: (clientId: string, id: string): Promise<Blob> =>
        tx.requestBlob("GET", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}/${pathParam(id, "id")}/forms/houmon_kango_kirokusho_2`),
      addVitalRef: (clientId: string, id: string, vitalId: string) =>
        tx.request<Record<string, unknown>>("POST", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}/${pathParam(id, "id")}/vital-refs`, { vitalId }),
      removeVitalRef: (clientId: string, id: string, vitalId: string) =>
        tx.request<null>("DELETE", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}/${pathParam(id, "id")}/vital-refs/${pathParam(vitalId, "vitalId")}`),
      addDocument: (clientId: string, id: string, documentId: string) =>
        tx.request<Record<string, unknown>>("POST", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}/${pathParam(id, "id")}/documents`, { documentId }),
      removeDocument: (clientId: string, id: string, documentId: string) =>
        tx.request<null>("DELETE", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}/${pathParam(id, "id")}/documents/${pathParam(documentId, "documentId")}`),
      listStatuses: (params: ListNursingVisitRecordStatusesQuery) =>
        tx.request<NursingVisitRecordStatus[]>("GET", `/nursing/visit-record-statuses${buildQueryString(params)}`),
      save: (input: SaveNursingVisitRecordInput) =>
        tx.request<NursingVisitSaveResult>("POST", `/nursing/visit-records/save`, input as unknown as Record<string, unknown>),
      updateSave: (clientId: string, id: string, input: UpdateSaveNursingVisitRecordInput) =>
        tx.request<NursingVisitSaveResult>("PATCH", `/nursing/visit-records/clients/${pathParam(clientId, "clientId")}/${pathParam(id, "id")}/save`, input as unknown as Record<string, unknown>),
      attachFile: (input: AttachNursingVisitRecordFileInput) =>
        tx.request<Record<string, unknown>>("POST", `/nursing/visit-records/attach-file`, input as unknown as Record<string, unknown>),
    },
    /** 訪問の録音（nursing_visit_recordings・音声はマイドライブのファイルを指す。文字起こしは短期保持。AI は記録書Ⅱの下書きだけを作る） */
    visitRecordings: {
      /** 録音の一覧（訪問・利用者・事業所で絞る。どれも任意）。録音の行はマイドライブのファイルを指し、`source.state` で元のファイルの今の状態（available / trashed / deleted）が分かる。`serviceDate` は職員が schedule:read を持つときだけ埋まる。 */
      list: (params?: ListNursingVisitRecordingsQuery) =>
        tx.request<NursingVisitRecordings>("GET", `/nursing/visit-recordings${buildQueryString(params)}`),
      /** マイドライブの本人の音声ファイルを訪問看護の録音として登録する（指すだけ・コピーしない）。1 訪問の合計で 2 時間まで。同じファイル・同じ訪問の再登録は既存の行を返す（created: false）。ドライブで消すと録音から再生できなくなる。 */
      registerFromDrive: (input: RegisterNursingVisitRecordingFromDriveInput) =>
        tx.request<NursingVisitRecordingRegistration>("POST", `/nursing/visit-recordings/from-drive`, input as unknown as Record<string, unknown>),
      /** 自分が録音した録り終えた録音（recordings）を、訪問看護の訪問の録音として登録する。1 訪問の合計で 2 時間まで。登録すると、録音はその事業所の訪問看護を見られる人に見えるようになる。同じ録音・同じ訪問の再登録は既存の行を返す（created: false）。 */
      registerFromRecording: (input: RegisterNursingVisitRecordingFromRecordingInput) =>
        tx.request<NursingVisitRecordingRegistration>("POST", `/nursing/visit-recordings/from-recording`, input as unknown as Record<string, unknown>),
      transcript: (id: string) =>
        tx.request<NursingRecordingTranscript>("GET", `/nursing/visit-recordings/${pathParam(id, "id")}/transcript`),
      retry: (visitId: string) => tx.request<null>("POST", `/nursing/visit-recordings/retry`, {visitId}),
      regenerate: (visitId: string, memo?: string) =>
        tx.request<NursingVisitRecordingDraft>("POST", `/nursing/visit-recordings/draft`, {visitId, memo}),
      delete: (id: string) => tx.request<void>("DELETE", `/nursing/visit-recordings/${pathParam(id, "id")}`),
      /** 自分が登録した録音を、記録書Ⅱの提出前に取り消す（nursing:write）。ほかの人の録音・提出後は delete（nursing:delete）。音声はマイドライブに残る。 */
      cancel: (id: string) =>
        tx.request<void>("POST", `/nursing/visit-recordings/${pathParam(id, "id")}/cancel`),
      /** 録音をマイドライブの別の音声ファイルに差し替える。nursing:delete が無ければ自分の提出前の録音だけ。前の文字起こしと下書きは消え、新しい録音から作り直す。 */
      replace: (id: string, input: RegisterNursingVisitRecordingFromDriveInput) =>
        tx.request<NursingVisitRecordingRegistration>("POST", `/nursing/visit-recordings/${pathParam(id, "id")}/replace`, input as unknown as Record<string, unknown>),
    },
    /** 一括印刷（計画書・報告書・指示書の交付依頼書を送れる利用者の分だけ 1 つの PDF に。封筒は単独） */
    bulkPrint: {
      /** GET /nursing/bulk-print/candidates — 一括印刷の対象（利用者ごとの書類の状態と宛先） */
      candidates: (query: NursingBulkPrintCandidatesQuery) =>
        tx.request<NursingBulkPrintCandidate[]>("GET", `/nursing/bulk-print/candidates${buildQueryString(query)}`),
      /** POST /nursing/bulk-print/pdf — 書類（または封筒）をまとめた PDF。権限の無い書類は除く */
      render: (input: RenderNursingBulkPrintRequest): Promise<Blob> =>
        tx.requestBlob("POST", "/nursing/bulk-print/pdf", input),
    },
    /** 24時間対応の記録（nursing_progress_notes・既読 / 印 / コメント / 緊急訪問。nursing・schedule の実装） */
    progressNotes: {
      list: (params?: ListNursingProgressNotesQuery) =>
        tx.request<NursingProgressNote[]>("GET", `/nursing/progress-notes${buildQueryString(params)}`),
      counts: (params?: CountNursingProgressNotesQuery) =>
        tx.request<NursingProgressNoteCounts>("GET", `/nursing/progress-notes/counts${buildQueryString(params)}`),
      countUnread: (params?: CountNursingProgressNoteUnreadQuery) =>
        tx.request<NursingProgressNoteUnreadCount>("GET", `/nursing/progress-notes/unread-count${buildQueryString(params)}`),
      /** オンコールの工程（電話などの対応・緊急の訪問）と記録の抜けを、利用者 × 月で返す。加算の判定ではない。 */
      processes: (params: ListNursingOncallProcessesQuery) =>
        tx.request<NursingOncallProcesses>("GET", `/nursing/progress-notes/processes${buildQueryString(params)}`),
      get: (id: string) =>
        tx.request<NursingProgressNoteDetail>("GET", `/nursing/progress-notes/${pathParam(id, "id")}`),
      /** 入力を弾く理由は QaitoApiError の code で分かる: RESPONDER_REQUIRED（対応した職員が記録の事業所に属していない・書いた人に職員の記録が無い）/ CLIENT_NOT_IN_FACILITY（利用者がその事業所の利用者ではない）/ PHONE_CALL_UNAVAILABLE（指した受電が見られない）。emergencyStartTime を渡すと結果が緊急訪問のとき続けて緊急訪問を作り、作れなければ記録は保存したまま emergencyFailure で理由を返す */
      create: (input: CreateNursingProgressNoteInput) =>
        tx.request<NursingProgressNoteSaved>("POST", `/nursing/progress-notes`, input as unknown as Record<string, unknown>),
      /** 入力を弾く理由は QaitoApiError の code で分かる: RESPONDER_REQUIRED（対応した職員が記録の事業所に属していない・書いた人に職員の記録が無い）/ CLIENT_NOT_IN_FACILITY（利用者がその事業所の利用者ではない）/ PHONE_CALL_UNAVAILABLE（指した受電が見られない）。emergencyStartTime を渡すと結果が緊急訪問のとき続けて緊急訪問を作り、作れなければ記録は保存したまま emergencyFailure で理由を返す */
      update: (id: string, input: UpdateNursingProgressNoteInput) =>
        tx.request<NursingProgressNoteSaved>("PATCH", `/nursing/progress-notes/${pathParam(id, "id")}`, input as unknown as Record<string, unknown>),
      delete: (id: string) =>
        tx.request<null>("PATCH", `/nursing/progress-notes/${pathParam(id, "id")}/delete`),
      markRead: (id: string) =>
        tx.request<{ read: true }>("POST", `/nursing/progress-notes/${pathParam(id, "id")}/read`),
      setFavorite: (id: string, input: SetNursingProgressNoteFavoriteInput) =>
        tx.request<{ favorite: boolean }>("PUT", `/nursing/progress-notes/${pathParam(id, "id")}/favorite`, input as unknown as Record<string, unknown>),
      createComment: (id: string, input: CreateNursingProgressNoteCommentInput) =>
        tx.request<NursingProgressNoteComment>("POST", `/nursing/progress-notes/${pathParam(id, "id")}/comments`, input as unknown as Record<string, unknown>),
      deleteComment: (id: string) =>
        tx.request<null>("PATCH", `/nursing/progress-note-comments/${pathParam(id, "id")}/delete`),
      releaseEmergencyVisit: (id: string) =>
        tx.request<NursingProgressNoteDetail>("POST", `/nursing/progress-notes/${pathParam(id, "id")}/release-visit`),
      createEmergencyVisit: (id: string, input: CreateNursingProgressNoteEmergencyVisitInput) =>
        tx.request<NursingProgressNoteEmergencyVisitResult>("POST", `/nursing/progress-notes/${pathParam(id, "id")}/emergency-visit`, input as unknown as Record<string, unknown>),
    },
    unplannedVisits: {
      /** 予定外の訪問を作る。区分（serviceCategory・serviceTypeCode・visitKind）の省略は直近の訪問看護の訪問から写し、見つからなければ 400 + code=SERVICE_TYPE_REQUIRED。主担当（primaryStaffId）の省略は呼んだ人の職員。途中で失敗したら訪問を取り消す（取り消せなければ details.visitId）。schedule の書き込み権限が要る */
      create: (input: CreateNursingUnplannedVisitInput) =>
        tx.request<NursingUnplannedVisit>("POST", `/nursing/unplanned-visits`, input as unknown as Record<string, unknown>),
    },
    visits: {
      /** 訪問を消す前の情報（有効な記録書Ⅱと、付け替え先の候補 = 同じ利用者・同じ日で、取り消しでも削除でもなく、有効な記録書Ⅱの無い訪問）。schedule:read も要る */
      removalOptions: (visitId: string) =>
        tx.request<NursingVisitRemovalOptions>("GET", `/nursing/visits/${pathParam(visitId, "visitId")}/removal-options`),
      /** 訪問を残して記録書Ⅱの下書きと録音を移す。 */
      reassign: (visitId: string, input: ReassignNursingRecordInput) =>
        tx.request<ReassignedNursingRecord>("POST", `/nursing/visits/${pathParam(visitId, "visitId")}/reassign`, input),
      /** 訪問を消す。記録書Ⅱが無ければそのまま削除。有れば recordAction: delete（下書きだけ・nursing:delete）か move（targetVisitId の訪問へ付け替え）が要り、無ければ 409 visit_has_nursing_record。提出済みの記録書Ⅱを delete すると 409 record_finalized。schedule:delete も要る */
      remove: (visitId: string, input?: RemoveNursingVisitInput) =>
        tx.request<NursingVisitRemoval>("POST", `/nursing/visits/${pathParam(visitId, "visitId")}/remove`, (input ?? {}) as unknown as Record<string, unknown>),
    },
    /** 訪問看護のホーム（今日の訪問・今夜のオンコール・未対応の件数） */
    home: {
      get: (params: GetNursingHomeQuery) =>
        tx.request<NursingHome>("GET", `/nursing/home${buildQueryString(params)}`),
    },
    /** AI が作って、まだ人が確かめていないもの（記録書Ⅰの文案・報告書の文案） */
    aiDrafts: {
      list: (params?: ListNursingAiDraftsQuery) =>
        tx.request<NursingAiDrafts>("GET", `/nursing/ai-drafts${buildQueryString(params)}`),
    },
    /** リハ職（PT・OT・ST）の訪問の確かめ（週の回数・２超・指示書との突き合わせ） */
    rehabChecks: {
      /** 利用者 × 月のリハ職の訪問を週ごとに数え、指示書のⅡ-1（1 日の分・週の回数）と比べる。date・startTime・endTime・qualification を渡すと、作ろうとしている訪問を足した札（週の回数・その日の回数と２超・指示書を超えるか）も返す。保存は止めない。指示書は clinical-record:read が無ければ instructionVisible=false */
      get: (clientId: string, params: NursingRehabChecksParams) =>
        tx.request<NursingRehabChecks>("GET", `/nursing/clients/${pathParam(clientId, "clientId")}/rehab-checks${buildQueryString(params)}`),
    },
    /** 利用者の直近2週間の様子（AI 要約） */
    clientSummary: {
      /** 利用者の「直近2週間の様子」「次にやること」の AI 要約。書き込まない（stale = 作り直しが要る / generating = 誰かが作り直し中）。 */
      get: (params: NursingClientSummaryInput) =>
        tx.request<NursingClientSummary>("GET", `/nursing/client-summary${buildQueryString(params)}`),
      /** 要約を作り直して保存する（AI を呼ぶ。誰かが作り直し中なら今の状態を返す）。 */
      regenerate: (input: NursingClientSummaryInput) =>
        tx.request<NursingClientSummary>("POST", `/nursing/client-summary/regenerate`, input as unknown as Record<string, unknown>),
    },
    /** 訪問看護の利用者一覧（名簿と次にやること） */
    roster: {
      /** 台帳の所属事業所で絞った看護名簿。plan_followupに契約期間・最終訪問・計画有効期間による計画書の未対応状態を返す。document_statusに計画書・記録書Ⅰの対応状況（nullは閲覧権限なし）を返す。契約のみでは対象外。事業所指定を省くと閲覧権限内の利用者を返す。 */
      list: (params: ListNursingRosterQuery) =>
        tx.request<NursingRoster>("GET", `/nursing/roster${buildQueryString(params)}`),
    },
  };
}
