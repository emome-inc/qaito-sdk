/**
 * サーバとクライアントで共通に使うエラー文言（`MESSAGES.errors` の中身）。
 *
 * 公開している @qaito/sdk のログイン部品（app-auth）が使うので、文言集の全体（index）から分けて置く。
 * 画面からは従来どおり `MESSAGES.errors.*` で引く。
 */
export const ERROR_MESSAGES = {
  unauthorized: "認証が必要です",
  forbidden: "権限がありません",
  staffBulkImportNeedsSensitive: "この取り込みには、職員の機密情報を書く権限が要ります",
  clientBulkImportNeedsClinical: "この取り込みには、臨床情報を書く権限が要ります",
  notFound: "データが見つかりません",
  /** 一意制約・状態の衝突（409）。HTTP アダプタが CONFLICT で使う */
  conflict: "この操作は現在の状態では実行できません",
  contactNoteChanged: "ほかの人が連絡帳の文を変えていたので、保存していません。今の文を確かめてから、もう一度保存してください",
  contactNoteExists: "この日の連絡帳がもうあります。今の連絡帳を直してください",
  nursingDocumentCopyFailed: "控えを残せなかったため、出力を止めました。もう一度お試しください。",
  serverError: "処理中にエラーが発生しました",
  databaseError: "データベースエラーが発生しました",
  planHasReviewRecords: "モニタリング・評価の記録がある計画は削除できません",
  planSheetConflict: "この表は、ほかで先に直されました。入力はこのまま残しています。読み込み直すと最新の内容になります（入力は消えます）。",
  /** 計画書の 409。確定した版・改訂で前になった版を直そうとしたときは、次にすることまで伝える（理由は care-plan の `CoreFailReason`） */
  planConflict: (reason?: string): string =>
    reason === "plan_confirmed"
      ? "確定した計画書は直せません。改訂してください"
      : reason === "plan_revised"
        ? "改訂済みの前の計画書は直せません。最新の計画書を開いてください"
        : ERROR_MESSAGES.conflict,
  planDateRequired: "確定にするには、第1表の作成年月日を入れてください",
  /** 明らかに欄に入らない値のまま状態を進めようとした（後ろに欄の見出しを添える） */
  sheetOverLimit: "欄に収まっていない所があります。短くしてから進めてください",
  rateLimited: "レートリミットに達しました",
  mfaRequired: "MFA 認証が必要です",
  oauthOrgMismatch: "別の組織でログインしています。このアプリを使う組織で入るには、いったんサインアウトしてから入り直してください。",
  invalidApiKey: "APIキーが無効です",
  organizationIdRequired: "X-Organization-Id ヘッダーが必須です",
  permissionDenied: "操作が許可されていません",
  /** 見るだけの権限で開いた画面の注（入力欄と保存は無効にしてある） */
  readOnlyView: "見るだけの権限です。変更は権限のある人に頼んでください",
  sectionNoPermission: "この情報は表示権限がありません",
  /** scope ベースの権限不足メッセージ（require-scope ミドルウェア用） */
  scopeRequired: (scope: string): string => `スコープ ${scope} が必要です`,
  rateLimitExceeded: "リクエストが多すぎます。しばらく時間を置いて再度お試しください",
  aiConcurrencyLimited: "AI が混み合っています。少し待ってから再送してください",
  networkError: "通信エラーが発生しました",
  sessionExpired: "セッションの有効期限が切れました。再度ログインしてください",
  invalidToken: "認証トークンが無効です",
  userNotFound: "ユーザーが見つかりません",
  clientNotFound: "利用者が見つかりません",
  /** 記録（保険者の登録・介護記録・請求など）が付いた利用者は物理削除できない（外部キー） */
  clientHasRecords: "記録がある利用者は削除できません。利用終了にしてください。",
  /** 確定済みの訪問看護記録書Ⅱ（法定記録）に添付された利用者書類は消さない。日付は訪問日（YYYY-MM-DD） */
  documentInFinalNursingRecord: (visitDates: readonly string[]): string =>
    `確定済みの記録書Ⅱ（${visitDates.join("・")}の訪問）に添付されているため削除できません。記録書Ⅱを下書きに戻してから削除してください。`,
  /** 記録書Ⅱに添付されていて、外せなかった（記録書Ⅱの権限が無い・削除済みの記録書Ⅱ） */
  documentInNursingRecord: "記録書Ⅱに添付されているため削除できません。記録書Ⅱから外してから削除してください。",
  provisionMonthConfirmed: "提供票の実績を確定した月です。提供票の確定を取り消してから直してください",
  /** 訪問看護の担当の職種が、従業員台帳の資格と合わない（schedule の `visit_provider_qualification`） */
  visitProviderQualificationMismatch: "従業員台帳の資格と違う職種は入れられません。従業員台帳を確認してください",
  insuranceUnresolved: "保険の自動判定と訪問の登録区分が違う訪問があります。訪問看護の利用者詳細の予定で確認してください",
  iryoMonthConfirmed: "医療の実績を確定した月です。確定を取り消してから直してください",
  /** 記録書Ⅱが付いた訪問は、schedule の deleteVisit では消せない（訪問看護の画面から記録書Ⅱを消すか付け替える） */
  visitHasNursingRecord: "記録書Ⅱがあるので消せません。訪問看護の画面から、記録書Ⅱを消すか付け替えてから消してください",
  /** 提出済みの記録書Ⅱは、訪問の削除に合わせて消せない（付け替えるか、提出を取り消してから） */
  nursingRecordFinalized: "提出済みの記録書Ⅱは消せません。別の訪問へ付け替えるか、記録書Ⅱを下書きに戻してから消してください",
  /** 訪問の削除で、記録書Ⅱの付け替え先に選べない訪問を指した */
  nursingRemovalTargetInvalid: "付け替え先に選べない訪問です。候補から選び直してください",
  /** 訪問を消せず、記録書Ⅱの片付けを元に戻すのにも失敗した（ID だけをログに残してある） */
  nursingRemovalRestoreFailed: "訪問を消せず、記録書Ⅱを元に戻す処理も完了しませんでした。訪問看護の画面で記録書Ⅱを確認してください",
  /** 実績を確定した月（医療の月の確定・提供票の実績の確定）の訪問看護記録書Ⅱは書けない。確定の取り消しが先（clinical-record） */
  nursingRecordMonthConfirmed: "実績を確定した月の記録書Ⅱです。確定を取り消してから直してください",
  /** 記録書Ⅱを確定していない実施済みの訪問がある月は、医療の実績を確定させない（件数だけ伝える） */
  iryoRecordsNotSubmitted: (count: number): string =>
    `記録書Ⅱを確定していない実施済みの訪問が ${count} 件あるため、確定できません`,
  /** 予定のままの医療の訪問がある月は確定させない（確定後はその訪問を実績にできないため。件数だけ伝える） */
  iryoVisitsStillScheduled: (count: number): string =>
    `予定のままの医療の訪問が ${count} 件あるため、確定できません。実施か中止を付けてから確定してください`,
  scheduleDesignationRequired: "この利用者の指定が決まりません。指定（区分と種類）を選んでください",
  /** 予定に入れる指定が、その日にその事業所の指定サービスに無い */
  scheduleDesignationNotOffered: "その日のこの事業所には、その指定サービスがありません。事業所の指定から選んでください",
  /** 区分だけ・種類だけでは予定の指定にならない */
  scheduleDesignationIncomplete: "指定は区分と種類の組で選んでください",
  /** 保険の手の直しは訪問看護（13 / 63）の訪問だけ */
  visitInsuranceNotAdjustable: "保険を変更できるのは訪問看護の訪問だけです",
  createFailed: "作成に失敗しました",
  ocrFailed: "書類の読み取り中にエラーが発生しました。時間をおいて再度お試しください。",
  ocrResultUnavailable: "書類の読み取り結果を取得できませんでした",
  ocrParseFailed: "書類の読み取り結果を解析できませんでした",
  ocrFileTooLarge:
    "ファイルが大きすぎて読み取れません。PDF などは 20MB まで、写真は 1 枚 3.75MB までです。PDF はページを分けるか、写真で撮り直してください。",
  aiDraftFailed: "AI の案を作れませんでした。もう一度試すと作れることがあります。",
  /** Guardrail（AI の安全の仕組み）が材料か答えを止めた。どちらかは Gateway の返しから分からない（答えの側なら、押し直すと通ることがある） */
  aiDraftBlocked: "AI の安全の仕組みが内容を止めたため、下書きを作れませんでした。もう一度試すと作れることがあります。続けて止まるときは、元の記録の内容が原因のことがあります。",
  /** 読み取り（OCR）のとき */
  ocrBlocked: "AI の安全の仕組みが内容を止めたため、読み取れませんでした。もう一度試しても同じになります。",
  aiDraftUnavailable: "AI素案の結果を取得できませんでした",
  aiDraftParseFailed: "AI素案結果の解析に失敗しました",
  aiSummaryFailed: "AI要約の作成中にエラーが発生しました",
  aiSummaryParseFailed: "AI要約の結果を読み取れませんでした",
  aiBusy: "AI の利用が集中しています。少し待って再試行してください。",
  /** 組織の AI の利用上限（日次予算・契約の月の上限）に達したとき。AI だけを止め、手での入力は続けられる */
  aiQuota: "AI の利用上限に達したため、AI は使えません。手で入力できます。",
  /** 帳票の欄に入る文字数を超えた欄があるとき（訪問看護の帳票） */
  paperCharsOver: (labels: string): string => `${labels}が帳票の文字数上限を超えています。短くしてから保存してください。`,
  fileTooLarge: "ファイルサイズが大きすぎます（15MB以下にしてください）",
  fileTypeNotAllowed: "許可されていないファイル形式です",
  fileMagicByteInvalid: "ファイルの形式が正しくありません",
  /** 一般的なサーバーエラー。(e as Error).message をクライアントに返す代わりに使用 */
  unexpected: "処理中にエラーが発生しました。時間をおいて再度お試しください",

  /**
   * 所有モジュールのゲート（scope / 柱 / AAL2 / 承認）で断られたときの文言。
   * 画面の Server Action がゲートの失敗コードを写すときに使う。
   * 引数はモジュールの表示名（例「介護記録モジュール」）。
   */
  moduleForbidden: (moduleName: string): string => `${moduleName}への権限がありません`,
  /** facility 認可境界で断られた書き込み（所属外の事業所への記録） */
  facilityWriteForbidden: "この事業所には記録できません",
  dayClosed: "この日は実績が確定済みのため変更できません。直すときは実績入力で確定を解除してください",
  /** 今日（JST）より先の日の実績の確定 */
  futureDayConfirm: "まだ来ていない日の実績は確定できません",
  disabilitySupportPeriodOverlap: "同じ証の中に、期間が重なる登録があります。前の分の終わりの日を先に直してください",
  disabilitySupportNumberTaken: "同じ市町村・同じ番号の受給者証が、すでに登録されています",
  clientNotMember: "この利用者は、この事業所に所属していません。所属を足すと書けます",
  /** 介護と障害福祉の指定を両方持つ事業所で、その日の利用者がどちらの記録か決まらない */
  serviceTypeUndecided: "この利用者のこの日の記録が、介護と障害福祉のどちらか決まりません。予定か契約を入れてください",
  /** その人の指定の実績表に無い項目を付けようとした */
  notInDesignationSheet: "この利用者の指定の実績表に無い項目です",
  /** 届出の要る加算だけに使う記録を、有効な届出が無い月に足す・直すとき */
  filingRequired: "この月に有効な加算の届出が無いので、足す・直すはできません。前に入れた記録は読めます",
  facilityUnresolved: "どの事業所の記録か決められません。事業所を指定してください",
  /** 利用票の月に書いた事業所が入っていないので、交付も渡した記録も残せない（month_facility_missing） */
  riyohyoMonthFacilityMissing:
    "この月の利用票に事業所が入っていないため、交付を記録できません。下書きなら、この月を削除して作り直してください。交付済みなら、管理者に連絡してください",
  kyotakuOfficeUnresolved: {
    /** 呼んだ人の範囲に 43 / 46 の事業所が 1 つも無い。行き先は管理コンソールの事業所 */
    kyotakuOfficeNone:
      "居宅介護支援の事業所がありません。管理コンソールの〔事業所〕で、サービス種類が居宅介護支援（または介護予防支援）の事業所を登録してください。",
    /** 事業所はあるが、利用者に担当の居宅が無く、居宅の事業所への所属も無い。行き先は顧客管理の〔家族・担当〕 */
    kyotakuOfficeNotAssigned:
      "この利用者の居宅介護支援の事業所が決まっていません。顧客管理の〔家族・担当〕で、担当の居宅介護支援事業所を決めてください。",
    /** 利用者が居宅の事業所に 2 つ以上所属していて 1 つに決まらない。行き先は顧客管理の〔家族・担当〕 */
    kyotakuOfficeAmbiguous:
      "この利用者は居宅介護支援の事業所に 2 つ以上所属しています。顧客管理の〔家族・担当〕で、担当の居宅介護支援事業所を 1 つ決めてください。",
  },
  planFacilityMissing: "この計画書は事業所が決まっていないため保存できません。管理者に知らせてください",
  outputNeedsRead: (labels: readonly string[]): string => `この出力には「${labels.join("・")}」の閲覧の権限が要ります`,
  needsReadFor: {
    registerFacility: (labels: readonly string[]): string => `事業所を登録するには「${labels.join("・")}」の閲覧の権限が要ります`,
  },
  /** 薬マスタ: 有効な行で名前が重なった（org 内 UNIQUE） */
  medicationNameDuplicate: "同じ名前の薬がすでに登録されています",
  /** 医療機関コードが組織の中で重なった（外の相手のマスタ・medical-institution） */
  institutionCodeDuplicate: "同じ医療機関コードの医療機関がすでに登録されています",
  institutionDuplicate: "同じ名前・同じ診療科の医療機関がすでに登録されています。一覧から選んでください",
  /** 所属するケアマネが残っている居宅介護支援事業所を消そうとした（care-office） */
  careOfficeHasManagers: "この事業所に所属するケアマネジャーがいるため削除できません。先にケアマネジャーを別の事業所へ移すか、削除してください",
  careManagerStaffTaken: "この職員はすでに別のケアマネジャーに結ばれています。先にそちらを外してください",
  careOfficeFacilityTaken: "この事業所はすでに名簿の別の居宅介護支援事業所に結ばれています。先にそちらを外してください",
  /** 担当者が残っている法人・団体の関係先を消そうとした（contact） */
  contactPartyHasChildren: "この関係先に所属する担当者がいるため削除できません。先に担当者を削除するか、別の関係先へ移してください",
  /** 統合先が使えない（自分自身・削除済み・別の組織・統合済み） */
  mergeTargetInvalid: "統合先に選べない相手です（同じ相手・削除済み・すでに統合済みのものは選べません）",
  /** 服薬管理: 薬が選ばれていない・薬マスタで削除された・開始が終了より後 */
  medicationScheduleInvalid: "入力データが不正です。薬と時間の範囲（開始は終了より前）を確かめてください",
  vitalRecheckThresholdsInvalid: "入力データが不正です。基準の値が入れられる範囲か、下限が上限より小さいかを確かめてください",
} as const;
