/**
 * 記録書Ⅱの入力の検査（`@qaito/schemas/nursing-visit-record-validation`）の文言。
 * 画面（欄の下・上部の帯）と サーバー（失敗した欄の文）が同じ文を使う。Zod の詳細は文にしない。
 */
export const NURSING_RECORD_VALIDATION_MESSAGES = {
  actualStartRequired: "実績の開始時刻を入力してください",
  actualEndRequired: "実績の終了時刻を入力してください",
  timeFormat: "HH:mm の形で入力してください",
  endEqualsStart: "終了時刻は開始時刻より後にしてください",
  endBeforeStart: "終了が開始より前です。日をまたぐときは「翌日にまたぐ」を選んでください",
  longVisit: (hours: number) => `訪問が ${hours} 時間を超えています。時刻を確認してください`,
  timeReasonRequired: "予定と 10 分以上ずれています。理由を入力してください",
  timeReasonTooLong: (max: number) => `理由は ${max} 字以内で入力してください`,
  notEndedYet: "実績の終わりより前は確定できません",
  notEnded: (actualEnd: string) => `実績の終わり（${actualEnd}）より前は確定できません`,
  primaryRequired: "主担当を 1 人選んでください",
  conditionRequired: "利用者の状態を入力してください",
  conditionTooLong: (max: number) => `利用者の状態は S・O・A・P の合計で ${max} 字以内にしてください`,
  soapMarksMissing: (marks: readonly string[]) => `${marks.join("・")} の欄が空です。S・O・A・P をすべて書いてください`,
  soapMarkEmpty: (label: string) => `${label}を入力してください`,
  careRequired: "実施した看護・リハの内容を 1 欄以上入力してください",
  /** 精神科訪問看護記録書Ⅱ（医療の実施 = 処置の列・その他 = 残りの 5 欄） */
  careRequiredPsychiatric: "医療の実施かその他を 1 欄以上入力してください",
  /** 印刷の枠ごとの字数（改行を含む）。`reserved` は精神科の「その他」で、体重・測定・添付の行のぶんを引いた残りであること */
  cellTooLong: (name: string, max: number, reserved = false) =>
    `${name}は 改行を含めて ${max} 字以内にしてください（改行は行の終わりまでを使います${reserved ? "。体重・測定・添付の行のぶんは引いてあります" : ""}）`,
  careTooLong: (max: number) => `この欄は ${max} 字以内で入力してください`,
  careTotalTooLong: (max: number) => `実施した看護・リハの内容は 6 欄の合計で ${max} 字以内にしてください`,
  commentTooLong: (max: number) => `備考は ${max} 字以内で入力してください`,
  vitalNotNumber: "数値で入力してください",
  vitalRange: (min: number, max: number, decimal: boolean) => `${decimal ? min.toFixed(1) : min}〜${decimal ? max.toFixed(1) : max} で入力してください`,
  vitalInteger: "整数で入力してください",
  bpOrder: "血圧は上の値を下の値より大きくしてください",
  vitalTimeRequired: "測定時刻を入力してください",
  firstVitalStartRequired: "測定値の保存には訪問開始時刻が必要です。",
  vitalTimeOrder: (previous: number) => `${previous} 回目の測定より後の時刻にしてください`,
  vitalTimeOutside: "測定時刻が訪問の時間の外です",
  lungNoteNeedsAdventitious: "副雑音のコメントは、副雑音が「あり」のときだけ入力できます",
  lungNoteTooLong: (max: number) => `副雑音のコメントは ${max} 字以内で入力してください`,
  gafInteger: "0〜100 の整数で入力してください",
  gafMissing: "月の最初の訪問です。GAF を記載してください",
  notSaved: (reason: string) => `この値は保存されていません（${reason}）`,
  autoSaveUnsaved: (count: number) => `保存できなかった欄 ${count}`,
  fixCount: (count: number) => `直す欄 ${count}`,
  fixCountNone: "確定に要る欄は入力済みです",
  timingNotSaved: "実績の時刻を保存できませんでした",
  nextDayLabel: "翌日にまたぐ",
} as const;
