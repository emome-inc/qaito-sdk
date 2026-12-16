import { z } from "zod";

/** 文章の欄（業務予定・業務実績）の最大文字数。 */
export const JOB_REPORT_TEXT_MAX = 5000;
/** 目標・目標の実績の最大文字数。 */
export const JOB_REPORT_GOAL_MAX = 1000;
/** 一言・出勤場所の最大文字数。 */
export const JOB_REPORT_NOTE_MAX = 1000;
/** 報告の事業所のほかに投稿する事業所の数の上限（組織の事業所の数より十分大きく） */
export const JOB_REPORT_POST_FACILITIES_MAX = 50;

/** 時刻（`HH:MM`・24 時間）。 */
const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "時刻は HH:MM の形で入力してください");
/** 業務日（`YYYY-MM-DD`・JST）。 */
const workDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "日付は YYYY-MM-DD の形で入力してください")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, "存在しない日付です");

const requiredText = (max: number, label: string) =>
  z
    .string()
    .max(max, `${label}は ${max} 文字以内で入力してください`)
    .refine((s) => s.trim().length > 0, `${label}は必須です`);
const optionalText = (max: number, label: string) =>
  z.string().max(max, `${label}は ${max} 文字以内で入力してください`).optional();

/** 出勤時の項目。 */
const startFields = {
  facilityId: z.string().uuid().optional(),
  postFacilityIds: z.array(z.string().uuid()).max(JOB_REPORT_POST_FACILITIES_MAX).optional(),
  location: requiredText(JOB_REPORT_NOTE_MAX, "出勤場所"),
  /** 業務予定（必須・下書きにカレンダーの予定が入る）。 */
  planText: requiredText(JOB_REPORT_TEXT_MAX, "業務予定"),
  /** 目標（必須・本人が書く）。 */
  goalText: requiredText(JOB_REPORT_GOAL_MAX, "目標"),
  /** 一言（任意）。 */
  startNote: optionalText(JOB_REPORT_NOTE_MAX, "一言"),
};

/** 退勤時の項目。 */
const endFields = {
  /** 次回の出勤の時刻。 */
  nextStartTime: timeOfDay.optional(),
  /** 業務実績（必須・下書きに出勤のときの業務予定と行動ログが入る）。 */
  doneText: requiredText(JOB_REPORT_TEXT_MAX, "業務実績"),
  /** 目標の実績。 */
  goalResultText: requiredText(JOB_REPORT_GOAL_MAX, "目標の実績"),
  /** 一言（任意）。 */
  endNote: optionalText(JOB_REPORT_NOTE_MAX, "一言"),
};

export const submitJobReportStartSchema = z.object({ ...startFields });
export type SubmitJobReportStartInput = z.infer<typeof submitJobReportStartSchema>;

export const submitJobReportEndSchema = z.object({
  workDate: workDate.optional(),
  ...endFields,
});
export type SubmitJobReportEndInput = z.infer<typeof submitJobReportEndSchema>;

/** 一覧の絞り込み。`facilityId` を省くと組織全体。`userId` を入れるとその人の履歴。 */
export const listJobReportsQuerySchema = z.object({
  /** 業務日（この日だけ）。`from` / `to` と一緒には使わない。 */
  date: workDate.optional(),
  from: workDate.optional(),
  to: workDate.optional(),
  facilityId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ListJobReportsQuery = z.infer<typeof listJobReportsQuerySchema>;

/** 下書きを作る日。省くと今日（JST）。 */
export const jobReportDraftQuerySchema = z.object({ workDate: workDate.optional() });

/** 自分の行動ログの日（`GET /job-report/me/activity?workDate=`）。省くと今日の状態と同じ日。未来の日は口が断る。 */
export const jobReportMyActivityQuerySchema = z.object({ workDate: workDate.optional() });

/** 報告の事業所のほかに投稿した事業所 1 つ。 */
export interface JobReportPostFacility {
  id: string;
  name: string;
}

/** 報告 1 件。退勤を出すまで、退勤時の項目は null。 */
export interface JobReport {
  id: string;
  userId: string;
  /** 報告した人の氏名。 */
  userName: string;
  /**
   * 報告した人の顔写真の版（写真の鍵の最後の部分・画像の `?v=` に使う）。写真が無い・アーカイブ済み・ルートアカウントの人は null。
   * 画像は `GET /job-report/people/:userId/photo`（job-report:read）。本人の分はポータルの `/api/me/photo?v=` と同じ値。
   */
  userPhotoVersion: string | null;
  workDate: string;
  /** 報告の事業所（必須）。 */
  facilityId: string;
  facilityName: string;
  /** 報告の事業所のほかに投稿した事業所（並びは選んだ順・名前つき）。退勤も同じ組に流れる */
  postFacilities: JobReportPostFacility[];
  /** 出勤場所（入力の 1 行） */
  location: string;
  /** 出勤の時刻（ISO 8601）。 */
  clockInAt: string;
  planText: string;
  goalText: string;
  startNote: string | null;
  /** 退勤の時刻（ISO 8601）。 */
  clockOutAt: string | null;
  /** 次回の出勤の時刻（`HH:MM`）。 */
  nextStartTime: string | null;
  doneText: string | null;
  goalResultText: string | null;
  endNote: string | null;
  /** 呼んだ人の報告か（直せるか）。 */
  mine: boolean;
  createdAt: string;
  updatedAt: string;
}

/** 1 人の顔写真の短い期限の署名 URL（`GET /job-report/people/:userId/photo`）。 */
export interface JobReportPhotoTicket {
  url: string;
}

/** 自分の今日の状態。 */
export type JobReportTodayState = "none" | "started" | "ended";
export interface JobReportMyToday {
  workDate: string;
  state: JobReportTodayState;
  report: JobReport | null;
}

/** 今日の予定 1 件（下書きの材料）。 */
export interface JobReportDraftEvent {
  title: string;
  /** 始まりの時刻（`HH:MM`）。終日の予定は null。 */
  startTime: string | null;
}

/** 出勤時の下書き。 */
export interface JobReportStartDraft {
  workDate: string;
  /** 今の時刻（`HH:MM`・JST）。 */
  clockInTime: string;
  /** 本人の既定の事業所（既定の所属 → 無ければ所属の先頭。報告の事業所の初期値）。所属が無ければ null。 */
  facilityId: string | null;
  events: JobReportDraftEvent[];
  /** 予定を並べた「業務予定」の下書き。予定が無ければ空。 */
  planText: string;
}

/** 今日の行動ログ 1 行（アプリ単位）。 */
/**
 * 行動ログの 1 つの対象（モジュール・基盤）。件数は書き込みだけ（読みは数えない）。作成・更新・削除のほかの動詞は
 * 寄せられるものは寄せ（保存・確定・チェックなど → 更新・アップロード・複写 → 作成）、寄せられないものは `other`（その他の操作）。
 */
export interface JobReportActivityItem {
  /** モジュール（または基盤）の表示名。引けなければ「その他」（英語の内部名は出さない） */
  label: string;
  /**
   * 画面がアイコンを引くモジュール（または基盤）の slug（監査の旧い頭は今の slug に読み替えたあと）。同じ名前（「その他」など）に
   * 違うモジュールがまとまった行は null。古い呼び手のために省いてよい欄
   */
  moduleSlug?: string | null;
  created: number;
  updated: number;
  deleted: number;
  other: number;
}

export interface JobReportActivityGroup {
  /** アプリの名前（アプリに寄らないモジュール・基盤はその名前） */
  label: string;
  /** 画面がアイコンを引く値（内部アプリの slug か、組み込みの外部アプリのキー）。アプリに寄らなければ null */
  appSlug: string | null;
  items: JobReportActivityItem[];
}

/**
 * 本人の行動ログ（`GET /job-report/me/activity`）。日は今日の状態と同じ決め方（退勤がまだの自分の行があればその日・無ければ今日）。
 * `truncated` は材料（その日の新しいほうから 5,000 行）を超えて打ち切ったか。
 */
export interface JobReportMyActivity {
  workDate: string;
  activity: JobReportActivityGroup[];
  truncated: boolean;
}

/** 退勤時の下書き。 */
export interface JobReportEndDraft {
  workDate: string;
  /** 今の時刻（`HH:MM`・JST）。 */
  clockOutTime: string;
  events: JobReportDraftEvent[];
  activity: JobReportActivityGroup[];
  /** 「業務実績」の下書き: 【業務実績】（その日の出勤の業務予定）と【行動ログ】（アプリ › モジュール › 何件）。どちらも無ければ空。 */
  doneText: string;
}

/** `summarizeMyActivity` の入力。省くと今日（JST）。 */
export const myActivitySummaryQuerySchema = z.object({ day: workDate.optional() });

/**
 * 基盤 audit の、マイジョブ報告の報告 1 つの行動ログの口（port 越しだけ）の入力。報告から引いた人と業務日。
 * 呼ぶのは job-report の手順だけで、利用者の入力を直に受けない。
 */
export const jobReportActivitySummaryQuerySchema = z.object({ userId: z.string().uuid(), day: workDate });

/** モジュールごとの件数（本人の分だけ。対象の ID・中身は持たない）。 */
export interface MyActivitySummaryLine {
  /** モジュールの slug（監査ログの `action` の頭）。 */
  module: string;
  /**
   * 資源（`action` の 2 つ目。core の行なら表の名前・REST のミドルウェアだけの行なら URL の語）。2 区切りの action は null。
   * 区切りの無い action も null。1 行は (module, resource) ごと。
   */
  resource: string | null;
  created: number;
  updated: number;
  deleted: number;
  /** 作成・更新・削除のどれにも当たらない操作。 */
  other: number;
  /** 生の動詞 → 件数（check・place・save・upload…）。区切りの無い action は入らない。見ただけの `read` は口が数えない */
  verbs: Record<string, number>;
}
export interface MyActivitySummary {
  day: string;
  lines: MyActivitySummaryLine[];
  /** 材料（その日の新しいほうから 5,000 行）を超えて打ち切ったか。true なら画面は「ほか多数」 */
  truncated: boolean;
}
