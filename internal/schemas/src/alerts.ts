
export const alertKindValues = [
  /** 保険者登録・負担割合証・公費の期限（client 3 テーブル）。 */
  "cert_expiry",
  /** 要介護認定の期限（30/60日）。 */
  "care_cert_expiry",
  /** 障害福祉の区分・支給決定・負担上限月額の期限（60 日前から・切れて 30 日まで）。 */
  "disability_cert_expiry",
  /** 計画書の期限（切れた物と、切れる前の 30 日以内）。 */
  "plan_expiry",
  /** 通所介護の今月のモニタリング報告がまだ（事業所ごとに 1 件）。 */
  "monitoring_due",
  /** 個別機能訓練計画の評価が 3 か月ごとの時期（1 人 1 件・14 日前から）。 */
  "evaluation_due",
  /** 栄養改善・口腔機能向上の評価が 3 か月ごとの時期（1 人 × 種類で 1 件・14 日前から）。 */
  "service_evaluation_due",
  /** ADL 維持等加算の、6 か月目の Barthel の測定（1 人 1 件・その月の間だけ）。 */
  "adl_measurement_due",
  /** 口腔・栄養スクリーニングが前回から 6 か月（事業所ごとに 1 件）。 */
  "screening_due",
  /** 出欠未入力（前の月の 1 日から昨日まで・事業所 × 日で 1 件）。 */
  "attendance_gap",
  /** LIFE 提出期限。 */
  "life_deadline",
  /** S1: 請求締切（毎月10日23:30）。 */
  "billing_deadline",
  /** S2: 消滅時効。 */
  "statute_of_limitations",
  /** S4: 指定6年更新期限。 */
  "designation_expiry",
  /** S5: 過誤申立・再審査期限。 */
  "kago_or_review_deadline",
  /** S6: 処遇改善届出期限。 */
  "shogu_filing",
  /** S7: 規模区分届出期限。 */
  "scale_filing",
  /** S7: 加算算定開始待ち（届出済みで billable_from 未到来）。 */
  "addition_filing_gate",
  /** 確定済みの明細書で、直した数え方だと額が変わる物（明細書 1 件ごと・期限なし）。 */
  "confirmed_recheck",
  /** その日に測った血圧（収縮期・拡張期）が本人の普段値から 2σ 以上ずれた（記録分析の「今日の要観察」と同じ判定）。 */
  "vital_bp_deviation",
  "schedule_designation_mismatch",
] as const;

export type AlertKind = (typeof alertKindValues)[number];

/** アラート重要度。critical=重大 / warning=注意 / info=情報。 */
export const alertSeverityValues = ["info", "warning", "critical"] as const;

export type AlertSeverity = (typeof alertSeverityValues)[number];

export type AlertItem = {
  kind: AlertKind;
  severity: AlertSeverity;
  /** 種別ラベルを上書きしたい場合の見出し（省略時はカタログの種別ラベルを使う）。 */
  title?: string;
  /** 表示対象の主体（利用者名・「事業所全体」等）。 */
  subject: string;
  client_id?: string | null;
  /** 期限日（'YYYY-MM-DD'）。集計系アラート（count のみ）では省略可。 */
  due_date?: string | null;
  /** 残日数（負値 = 期限超過）。due_date が無い集計系アラートでは省略可。 */
  days_left?: number | null;
  /** 件数（集計系アラート用。例: 出欠未入力の人数）。 */
  count?: number | null;
  /**
   * 遷移先（所有モジュール画面への絶対 URL、または同一モジュール内の相対パス）。
   * 行き先のアプリが準備中（`@qaito/schemas/release` の UNRELEASED_APPS）のときは空文字で、理由は `link_note`。
   */
  link: string;
  /** 押せないときの理由の文（例「訪問介護は準備中です」）。押せるときは無い（判定は toAlertItems の 1 か所） */
  link_note?: string | null;
  /** 遷移先モジュールの slug（deeplink の宛先モジュール）。 */
  module_slug: string;
};

export type AlertDraft = Omit<AlertItem, "link"> & {
  /** 遷移先アプリの slug（deeplink のホスト部になる） */
  link_app: string;
  /** 遷移先アプリ内のパス（先頭 `/`） */
  link_path: string;
};
