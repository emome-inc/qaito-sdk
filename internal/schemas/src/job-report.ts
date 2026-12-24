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

/** 農園の作物（規則と値段は `@qaito/modules/job-report/pure` の `FARM_CROPS`）。 */
export const farmCropKeySchema = z.enum(["turnip", "tomato", "carrot", "corn", "eggplant", "pumpkin", "strawberry"]);
export type FarmCropKey = z.infer<typeof farmCropKeySchema>;

/** 農園の水やり・収穫（`index` はマスの番号・0 始まり。レベルで開いていない番号は口が `invalid_tile` で断る）。 */
export const farmTileSchema = z.object({ tile: z.number().int() });
/** 水やり。`tile` だけ = そのマスに 1 回。`times` = そのマスに続けてやる回数。`max` = やれるだけ（`tile` を省くと、畑の育っているマス全部に）。
 * どれも、実るまで・しずくが尽きるまでで止まる。`tile` も `max` も無い入力は口が断る */
export const farmWaterSchema = z.object({ tile: z.number().int().optional(), times: z.number().int().min(1).max(100).optional(), max: z.boolean().optional() });
/** 農園の種まき。 */
export const farmPlantSchema = z.object({ tile: z.number().int(), crop: farmCropKeySchema });

/** 期間の行動ログの幅の上限（`from` と `to` の日を含めた日数）。月の表示（前後の週を含む）と 2 か月の比べが入る。 */
export const ACTIVITY_RANGE_MAX_DAYS = 62;

const DAY_MS = 24 * 60 * 60 * 1000;
const epochDay = (date: string): number => Date.parse(`${date}T00:00:00Z`) / DAY_MS;

/** `from` から `to` までの全部の日（`YYYY-MM-DD`・両端を含む・順）。`from` が後なら空。 */
export function activityRangeDates(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let d = epochDay(from); d <= epochDay(to); d++) dates.push(new Date(d * DAY_MS).toISOString().slice(0, 10));
  return dates;
}

/** 期間の形（`from` <= `to`・幅は上限まで）。「`to` は今日まで」は今日を知っている口の側で見る。 */
const activityRangeSchema = z.object({ from: workDate, to: workDate }).superRefine(({ from, to }, ctx) => {
  if (from > to) ctx.addIssue({ code: "custom", path: ["from"], message: "開始日は終了日より前にしてください" });
  else if (epochDay(to) - epochDay(from) + 1 > ACTIVITY_RANGE_MAX_DAYS) {
    ctx.addIssue({ code: "custom", path: ["to"], message: `期間は ${ACTIVITY_RANGE_MAX_DAYS} 日以内にしてください` });
  }
});

/** 自分の期間の行動ログ（`GET /job-report/me/activity/trend?from=&to=`）。未来の日は口が断る。 */
export const jobReportMyActivityTrendQuerySchema = activityRangeSchema;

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

/** 期間の行動ログの 1 日。書き込みの無い日は `activity` が空。 */
export interface JobReportMyActivityTrendDay {
  workDate: string;
  activity: JobReportActivityGroup[];
}

/** 本人の期間の行動ログ（`GET /job-report/me/activity/trend`）。`days` は `from` から `to` までの全部の日（順）。 */
export interface JobReportMyActivityTrend {
  from: string;
  to: string;
  days: JobReportMyActivityTrendDay[];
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

/** `summarizeMyActivityRange` の入力（業務日〔JST〕の期間・両端を含む）。 */
export const myActivitySummaryRangeQuerySchema = activityRangeSchema;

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

/** `summarizeMyActivityRange` の結果。`days` は `from` から `to` までの全部の日（順・書き込みの無い日は `lines` が空）。 */
export interface MyActivitySummaryRange {
  from: string;
  to: string;
  days: MyActivitySummary[];
}

/** 自分の区画の 1 マス。`waters` は作物が実るまでの水やりの回数（空きは 0）。 */
export interface JobFarmTile {
  index: number;
  crop: FarmCropKey | null;
  /** 収穫のあとに植える作物（null = 同じ作物） */
  next: FarmCropKey | null;
  water: number;
  waters: number;
  wateredToday: number;
  ripe: boolean;
}

/** 自分の区画。`levelXp` は今のレベルの始まりの XP・`nextLevelXp` は次のレベルの始まりの XP（最後のレベルは null）。 */
export interface JobFarmPlot {
  points: number;
  xp: number;
  level: number;
  levelXp: number;
  nextLevelXp: number | null;
  tileCount: number;
  tiles: JobFarmTile[];
  harvestTotal: number;
  collection: Partial<Record<FarmCropKey, number>>;
}

/** 自分の農園（`GET /job-report/me/farm` と、遊ぶ口の戻り値）。`collectable` は今受け取れる点（null = 数え直していない。種まき・水やり・収穫の戻り）。 */
export interface JobFarmMine {
  today: string;
  plot: JobFarmPlot;
  collectable: number | null;
}

/** 事業所の農園の 1 人ぶん。出すのは名前・レベル・作物の姿だけ。 */
export interface JobFarmNeighbor {
  name: string;
  isMe: boolean;
  level: number;
  tiles: { crop: FarmCropKey | null; stage: 0 | 1 | 2 | 3 | 4 }[];
}

/** 事業所の農園（`GET /job-report/farm`）。 */
export interface JobFarmFacility {
  facilityId: string | null;
  plots: JobFarmNeighbor[];
  /** 100 人で切れたか */
  more: boolean;
}
