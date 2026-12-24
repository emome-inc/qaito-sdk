import { z } from "zod";
import { partialForUpdate } from "./partial-for-update";

/** カレンダーの持ち主の種類（個人 / 事業所）。DB は 0660 の CHECK。 */
export const CALENDAR_OWNER_KINDS = ["user", "facility"] as const;
export type CalendarOwnerKind = (typeof CALENDAR_OWNER_KINDS)[number];

export const CALENDAR_SOURCES = ["local", "google"] as const;
export type CalendarSource = (typeof CALENDAR_SOURCES)[number];

/** 予定のタイトルの最大文字数。 */
export const CALENDAR_EVENT_TITLE_MAX = 200;
/** 予定の説明の最大文字数。 */
export const CALENDAR_EVENT_DESCRIPTION_MAX = 5000;
/** 予定の場所の最大文字数。 */
export const CALENDAR_EVENT_LOCATION_MAX = 200;
/** 一覧で 1 回に取れる期間の最大日数（月の表示の前後の週を含めて足りる幅）。 */
export const CALENDAR_LIST_MAX_DAYS = 92;
/** 一覧で 1 回に返す予定の最大件数。 */
export const CALENDAR_LIST_MAX_ROWS = 2000;
/** タイムゾーンの既定（日本の業務の既定）。 */
export const CALENDAR_DEFAULT_TIMEZONE = "Asia/Tokyo";
/** 個人のカレンダーを作るときの名前。 */
export const CALENDAR_PERSONAL_DEFAULT_NAME = "マイカレンダー";

/** 事業所に反映した予定の種類（担当者会議 / レク・イベント / 管理者会議 / 事業所会議 / 訓練・点検 / 研修 / 会議 / 訪問診療の同行 / その他）。見出しは @qaito/vocabulary/calendar */
export const CALENDAR_FACILITY_EVENT_CATEGORIES = [
  "care_conference",
  "recreation",
  "manager_meeting",
  "facility_meeting",
  "drill",
  "training",
  "meeting",
  "home_medical_visit",
  "other",
] as const;
export type CalendarFacilityEventCategory = (typeof CALENDAR_FACILITY_EVENT_CATEGORIES)[number];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isCalendarDate(v: string): boolean {
  if (!DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** IANA のタイムゾーン名として解釈できるか。 */
export function isIanaTimezone(v: string): boolean {
  if (v.length === 0 || v.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: v });
    return true;
  } catch {
    return false;
  }
}

/** `YYYY-MM-DD` 同士の日数の差（to − from）。 */
export function calendarDaysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** RRULE の文字列の最大長 */
export const CALENDAR_RRULE_MAX = 200;
const RRULE_CHARS = /^[A-Za-z0-9=;,:+-]+$/;

const calendarDate = z.string().refine(isCalendarDate, "日付の形式が正しくありません");
const isoDateTime = z.iso.datetime({ offset: true, message: "日時の形式が正しくありません" });
const timezone = z.string().refine(isIanaTimezone, "タイムゾーンが正しくありません");

/**
 * 予定の事業所への反映（作るとき・付けるとき）。事業所のカレンダーに作るときは同じ欄を事業所の予定の欄として受ける
 * （`facilityId` は親の事業所と同じでなければ入力の誤り・core が確かめる）。
 */
export const calendarShowOnSchema = z.object({
  /** 反映先。個人の予定では必須・事業所のカレンダーの予定では省略できる（入れ先の事業所） */
  facilityId: z.uuid("事業所の指定が正しくありません").optional(),
  category: z.enum(CALENDAR_FACILITY_EVENT_CATEGORIES),
  clientId: z.uuid("利用者の指定が正しくありません").nullable().optional(),
});
export type CalendarShowOnInput = z.infer<typeof calendarShowOnSchema>;

/** 反映の部分更新（送ったキーだけ。`facilityId` を変えるのは「外して付ける」と同じ） */
export const calendarShowOnPatchSchema = z.object({
  facilityId: z.uuid("事業所の指定が正しくありません").optional(),
  category: z.enum(CALENDAR_FACILITY_EVENT_CATEGORIES).optional(),
  clientId: z.uuid("利用者の指定が正しくありません").nullable().optional(),
});
export type CalendarShowOnPatch = z.infer<typeof calendarShowOnPatchSchema>;

/** 資源の種類（車両 / 会議室） */
export const CALENDAR_RESOURCE_KINDS = ["vehicle", "room"] as const;
export type CalendarResourceKind = (typeof CALENDAR_RESOURCE_KINDS)[number];

/** 予定 1 件に付けられる資源の数の上限（入力の大きさの歯止め） */
export const CALENDAR_RESOURCES_PER_EVENT_MAX = 10;

/** 予定に付ける資源 1 つ */
export const calendarResourceRefSchema = z.object({
  kind: z.enum(CALENDAR_RESOURCE_KINDS),
  id: z.uuid("資源の指定が正しくありません"),
});
export type CalendarResourceRef = z.infer<typeof calendarResourceRefSchema>;

/** 予定に付ける資源の一覧（**この一覧に置き換える**。空で全部外す・同じ資源は 1 度だけ） */
export const calendarResourcesInputSchema = z
  .array(calendarResourceRefSchema)
  .max(CALENDAR_RESOURCES_PER_EVENT_MAX)
  .refine((rs) => new Set(rs.map((r) => `${r.kind}:${r.id}`)).size === rs.length, { message: "同じ資源が 2 回ある" });

/** 参加者の役（主催 / 必須 / 任意） */
export const CALENDAR_ATTENDEE_ROLES = ["organizer", "required", "optional"] as const;
export type CalendarAttendeeRole = (typeof CALENDAR_ATTENDEE_ROLES)[number];

/** 1 つの予定に招ける人数の上限 */
export const CALENDAR_ATTENDEES_MAX = 100;

/** 予定に招く人の一覧（`setCalendarAttendeesSchema` と予定を作るときの `attendees` が同じ形） */
export const calendarAttendeesInputSchema = z
  .array(
    z.object({
      userId: z.uuid("参加者の指定が正しくありません"),
      role: z.enum(CALENDAR_ATTENDEE_ROLES).default("required"),
    }),
  )
  .max(CALENDAR_ATTENDEES_MAX, `参加者は ${CALENDAR_ATTENDEES_MAX} 人までです`);

/** 予定の項目（前後関係・終日の組み合わせの検査を含まない素の形。作成・部分更新の両方の元）。 */
const calendarEventFieldsSchema = z.object({
  /** 入れるカレンダー。省略 = 自分の個人のカレンダー（無ければ作る）。`facilityId` とどちらか一方 */
  calendarId: z.uuid("カレンダーの指定が正しくありません").optional(),
  /** 事業所のカレンダーに作る（無ければ作る）。`calendarId` とどちらか一方。`showOn`（種類は必須）も送る */
  facilityId: z.uuid("事業所の指定が正しくありません").optional(),
  title: z
    .string()
    .trim()
    .min(1, "タイトルは必須です")
    .max(CALENDAR_EVENT_TITLE_MAX, `タイトルは ${CALENDAR_EVENT_TITLE_MAX} 文字以内で入力してください`),
  description: z
    .string()
    .max(CALENDAR_EVENT_DESCRIPTION_MAX, `説明は ${CALENDAR_EVENT_DESCRIPTION_MAX} 文字以内で入力してください`)
    .nullable()
    .optional(),
  location: z
    .string()
    .trim()
    .max(CALENDAR_EVENT_LOCATION_MAX, `場所は ${CALENDAR_EVENT_LOCATION_MAX} 文字以内で入力してください`)
    .nullable()
    .optional(),
  /** 終日の予定か */
  allDay: z.boolean().default(false),
  /** 時刻のある予定の開始・終了（オフセット付き ISO 8601） */
  startsAt: isoDateTime.nullable().optional(),
  endsAt: isoDateTime.nullable().optional(),
  /** 終日の予定の開始日・終了日（`YYYY-MM-DD`。endDate は含む日） */
  startDate: calendarDate.nullable().optional(),
  endDate: calendarDate.nullable().optional(),
  /** IANA のタイムゾーン（既定 Asia/Tokyo） */
  timezone: timezone.optional(),
  rrule: z.string().trim().max(CALENDAR_RRULE_MAX, "繰り返しの指定が長すぎます").regex(RRULE_CHARS, "繰り返しの指定が正しくありません").nullable().optional(),
  /** 事業所への反映（作るとき）。事業所のカレンダーに作るときは必須（種類） */
  showOn: calendarShowOnSchema.nullable().optional(),
  /** 予定に付ける資源（車両・会議室）。範囲の中の事業所の資源だけ・繰り返しは終わりが要り最長 1 年（段 E） */
  resources: calendarResourcesInputSchema.optional(),
  /** 参加者（作るときだけ。同じ組織の在籍の職員・予定と同じトランザクションで入れる。あとから変えるのは setAttendees） */
  attendees: calendarAttendeesInputSchema.optional(),
});

/**
 * 予定の作成・更新。
 *
 * - 終日（`allDay: true`）: `startDate` と `endDate`（含む日・開始以降）が要る。時刻は持たない
 * - 時刻あり（`allDay: false`）: `startsAt` と `endsAt`（開始より後）が要る。日付は持たない
 *
 * 更新は core が「既存の行 + 送られてきたキー」を合わせてから、このスキーマで検証する
 * （部分更新でも前後関係と終日の組み合わせを必ず検査するため）。
 */
export const calendarEventInputSchema = calendarEventFieldsSchema.superRefine((v, ctx) => {
  if (v.calendarId && v.facilityId) {
    ctx.addIssue({ code: "custom", path: ["facilityId"], message: "カレンダーと事業所はどちらか一方を指定してください" });
  }
  if (v.allDay) {
    if (!v.startDate) ctx.addIssue({ code: "custom", path: ["startDate"], message: "開始日は必須です" });
    if (!v.endDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "終了日は必須です" });
    if (v.startsAt || v.endsAt) {
      ctx.addIssue({ code: "custom", path: ["startsAt"], message: "終日の予定に時刻は指定できません" });
    }
    if (v.startDate && v.endDate && v.endDate < v.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "終了日は開始日以降にしてください" });
    }
    return;
  }
  if (!v.startsAt) ctx.addIssue({ code: "custom", path: ["startsAt"], message: "開始の日時は必須です" });
  if (!v.endsAt) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "終了の日時は必須です" });
  if (v.startDate || v.endDate) {
    ctx.addIssue({ code: "custom", path: ["startDate"], message: "時刻のある予定に終日の日付は指定できません" });
  }
  if (v.startsAt && v.endsAt && !(Date.parse(v.endsAt) > Date.parse(v.startsAt))) {
    ctx.addIssue({ code: "custom", path: ["endsAt"], message: "終了は開始より後にしてください" });
  }
});
export type CalendarEventInput = z.infer<typeof calendarEventInputSchema>;

/**
 * 予定の部分更新（送ったキーだけ）。core は**これで送られた値の形を確かめてから**、
 * 既存の行と合わせて `calendarEventInputSchema` で検証する。
 * `.default()` は剥がしてある（送っていない `allDay` を false に戻さない）。
 * カレンダーの付け替え（`calendarId` / `facilityId`）は受けない（反映の事業所は `showOn` で変える）。
 */
export const calendarEventPatchSchema = partialForUpdate(calendarEventFieldsSchema.omit({ calendarId: true, facilityId: true, showOn: true, resources: true, attendees: true }));
export type CalendarEventPatch = z.infer<typeof calendarEventPatchSchema>;

/** 一覧で一度に指せるカレンダー・事業所の数 */
export const CALENDAR_LIST_MAX_TARGETS = 50;

/** クエリ文字列のカンマ区切り（`a,b`）と配列の両方を配列にそろえる */
const idList = (message: string) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.split(",").map((x) => x.trim()).filter(Boolean) : v),
    z.array(z.uuid(message)).min(1).max(CALENDAR_LIST_MAX_TARGETS),
  );

export const calendarEventListQuerySchema = z
  .object({
    from: calendarDate,
    to: calendarDate,
    calendarId: z.uuid("カレンダーの指定が正しくありません").optional(),
    /** 引くカレンダー（見えるものとの積・見えない ID が混ざったら NOT_FOUND） */
    calendarIds: idList("カレンダーの指定が正しくありません").optional(),
    /** 事業所のレイヤー（反映先がその事業所の予定 = 事業所のカレンダーの予定 + 反映した個人の予定）。指したときだけ返す */
    facilityIds: idList("事業所の指定が正しくありません").optional(),
    /** true = 各行に参加者の userId の一覧（attendeeUserIds・主催を含む）を付ける。クエリ文字列の "true" / "false" も受ける */
    includeAttendees: z.preprocess((v) => (v === "true" ? true : v === "false" ? false : v), z.boolean()).optional(),
    /**
     * 関係する利用者で絞る（`facilityIds` の事業所に反映した予定のうち、その利用者を付けたものだけ）。
     * 利用者の側から予定を見る画面（訪問看護の利用者の詳細・月間スケジュール・週間パターン）が使う。`facilityIds` が要る
     */
    clientId: z.uuid("利用者の指定が正しくありません").optional(),
  })
  .superRefine((v, ctx) => {
    if (v.clientId && !(v.facilityIds && v.facilityIds.length > 0)) {
      ctx.addIssue({ code: "custom", path: ["facilityIds"], message: "利用者で絞るときは事業所を指定してください" });
    }
    const days = calendarDaysBetween(v.from, v.to);
    if (days < 0) {
      ctx.addIssue({ code: "custom", path: ["to"], message: "期間の終わりは始まり以降にしてください" });
    } else if (days + 1 > CALENDAR_LIST_MAX_DAYS) {
      ctx.addIssue({ code: "custom", path: ["to"], message: `期間は ${CALENDAR_LIST_MAX_DAYS} 日以内にしてください` });
    }
  });
export type CalendarEventListQuery = z.infer<typeof calendarEventListQuerySchema>;

/** 繰り返しの予定を変える・消す範囲（この予定だけ / これ以降 / すべて） */
export const CALENDAR_EDIT_SCOPES = ["this", "following", "all"] as const;
export type CalendarEditScope = (typeof CALENDAR_EDIT_SCOPES)[number];

/**
 * 繰り返しの予定のどの回か。繰り返しの無い予定では無視する。
 * `occurrenceStart` は一覧が返す回の識別子（ISO 8601）。`this` と `following` では必須。
 */
export const calendarOccurrenceTargetSchema = z
  .object({
    scope: z.enum(CALENDAR_EDIT_SCOPES).default("all"),
    occurrenceStart: isoDateTime.optional(),
  })
  .superRefine((v, ctx) => {
    if (v.scope !== "all" && !v.occurrenceStart) {
      ctx.addIssue({ code: "custom", path: ["occurrenceStart"], message: "どの回かを指定してください" });
    }
  });
export type CalendarOccurrenceTarget = z.infer<typeof calendarOccurrenceTargetSchema>;

/**
 * 「この予定だけ」の変更（例外の `override`・jsonb の型の SoT）。送ったキーだけを親から上書きする。
 * 終日 ⇄ 時刻ありの切り替えと繰り返しの変更は回ごとにはできない（「すべて」か「これ以降」で行う）。
 */
export const calendarEventOverrideSchema = z
  .object({
    title: calendarEventFieldsSchema.shape.title.optional(),
    description: calendarEventFieldsSchema.shape.description,
    location: calendarEventFieldsSchema.shape.location,
    startsAt: isoDateTime.optional(),
    endsAt: isoDateTime.optional(),
    startDate: calendarDate.optional(),
    endDate: calendarDate.optional(),
  })
  .strict();
export type CalendarEventOverride = z.infer<typeof calendarEventOverrideSchema>;

/** 例外の種類（その回の取り消し / 変更） */
export const CALENDAR_EXCEPTION_KINDS = ["cancelled", "modified"] as const;
export type CalendarExceptionKind = (typeof CALENDAR_EXCEPTION_KINDS)[number];

export const CALENDAR_SHARE_LEVELS = ["view", "edit"] as const;
export type CalendarShareLevel = (typeof CALENDAR_SHARE_LEVELS)[number];
export const CALENDAR_SHARE_INPUT_LEVELS = CALENDAR_SHARE_LEVELS;

export const CALENDAR_SHARE_SUBJECT_KINDS = ["user"] as const;
export type CalendarShareSubjectKind = (typeof CALENDAR_SHARE_SUBJECT_KINDS)[number];

/** 共有を足す・変える（同じ人なら上書き）。共有先は人だけ・レベルは 見る / 編集 */
export const setCalendarShareSchema = z.object({
  subjectKind: z.literal("user"),
  subjectId: z.uuid("共有先の指定が正しくありません"),
  level: z.enum(CALENDAR_SHARE_INPUT_LEVELS),
});
export type SetCalendarShareInput = z.infer<typeof setCalendarShareSchema>;

/**
 * 予定の更新の本文の全体（REST・ツール）。予定の部分更新 + 繰り返しの範囲（`scope` / `occurrenceStart`）。
 * core は 2 つに分けて確かめる（`calendarEventPatchSchema` と `calendarOccurrenceTargetSchema`）。
 */
export const calendarEventUpdateBodySchema = calendarEventPatchSchema.extend({
  /** 反映の部分更新。`null` で反映を外す（個人の予定だけ・事業所のカレンダーの予定は外せない） */
  showOn: calendarShowOnPatchSchema.nullable().optional(),
  /** 予定に付ける資源をこの一覧に置き換える（空で全部外す・省略 = 変えない・段 E） */
  resources: calendarResourcesInputSchema.optional(),
  scope: z.enum(CALENDAR_EDIT_SCOPES).optional(),
  occurrenceStart: isoDateTime.optional(),
});
export type CalendarEventUpdateBody = z.infer<typeof calendarEventUpdateBodySchema>;

/** 出欠（未回答 / 参加 / 不参加 / 未定） */
export const CALENDAR_ATTENDEE_RESPONSES = ["needs_action", "accepted", "declined", "tentative"] as const;
export type CalendarAttendeeResponse = (typeof CALENDAR_ATTENDEE_RESPONSES)[number];

/**
 * 参加者を丸ごと置き換える（同じ人の出欠は残す）。参加者は同じ組織の職員だけ（core が確かめる）。
 * 繰り返しの予定の出欠は系列全体（回ごとには持たない）。
 */
export const setCalendarAttendeesSchema = z.object({
  attendees: calendarAttendeesInputSchema,
});
export type SetCalendarAttendeesInput = z.infer<typeof setCalendarAttendeesSchema>;

/** 自分の出欠を返す（本人だけ・未回答には戻せない） */
export const respondToCalendarInviteSchema = z.object({
  response: z.enum(["accepted", "declined", "tentative"]),
});
export type RespondToCalendarInviteInput = z.infer<typeof respondToCalendarInviteSchema>;

/** リマインダーの「何分前」の上限（4 週間） */
export const CALENDAR_REMINDER_MAX_MINUTES = 40320;
/** 1 つの予定に付けられる自分のリマインダーの数 */
export const CALENDAR_REMINDERS_MAX = 5;

/** 自分のリマインダーを丸ごと置き換える（本人の分だけ）。空 = なし */
export const setCalendarRemindersSchema = z.object({
  minutesBefore: z
    .array(z.number().int().min(0).max(CALENDAR_REMINDER_MAX_MINUTES))
    .max(CALENDAR_REMINDERS_MAX, `リマインダーは ${CALENDAR_REMINDERS_MAX} 個までです`),
});
export type SetCalendarRemindersInput = z.infer<typeof setCalendarRemindersSchema>;

/** 空き時間を探す人数の上限 */
export const CALENDAR_FREE_TIME_MAX_USERS = 20;
/** 空き時間を探す期間の上限（日） */
export const CALENDAR_FREE_TIME_MAX_DAYS = 31;

/**
 * 空き時間を探す（指定した人がみな空いている枠）。返すのは「いつ埋まっているか」だけで、予定の中身は返さない。
 * 期間はオフセット付き ISO 8601・31 日まで。`minMinutes` より短い空きは返さない。
 */
export const findCalendarFreeTimeSchema = z
  .object({
    userIds: z.array(z.uuid("人の指定が正しくありません")).min(1, "人を選んでください").max(CALENDAR_FREE_TIME_MAX_USERS),
    from: isoDateTime,
    to: isoDateTime,
    minMinutes: z.number().int().min(5).max(1440).default(30),
  })
  .superRefine((v, ctx) => {
    const span = Date.parse(v.to) - Date.parse(v.from);
    if (!(span > 0)) ctx.addIssue({ code: "custom", path: ["to"], message: "期間の終わりは始まりより後にしてください" });
    else if (span > CALENDAR_FREE_TIME_MAX_DAYS * 86_400_000) {
      ctx.addIssue({ code: "custom", path: ["to"], message: `期間は ${CALENDAR_FREE_TIME_MAX_DAYS} 日以内にしてください` });
    }
  });
export type FindCalendarFreeTimeInput = z.infer<typeof findCalendarFreeTimeSchema>;

/** 送迎表で車が使われている時間帯を引ける期間の上限（日数・両端を含む・transport の口と同じ） */
export const CALENDAR_VEHICLE_TRANSPORT_USAGE_MAX_DAYS = 31;

export const calendarVehicleTransportUsageQuerySchema = z
  .object({
    facilityId: z.uuid("事業所の指定が正しくありません"),
    from: calendarDate,
    to: calendarDate,
    vehicleId: z.uuid("車両の指定が正しくありません").optional(),
  })
  .superRefine((v, ctx) => {
    const days = calendarDaysBetween(v.from, v.to);
    if (days < 0) ctx.addIssue({ code: "custom", path: ["to"], message: "期間の終わりは始まり以降にしてください" });
    else if (days + 1 > CALENDAR_VEHICLE_TRANSPORT_USAGE_MAX_DAYS) {
      ctx.addIssue({ code: "custom", path: ["to"], message: `期間は ${CALENDAR_VEHICLE_TRANSPORT_USAGE_MAX_DAYS} 日以内にしてください` });
    }
  });
export type CalendarVehicleTransportUsageQuery = z.infer<typeof calendarVehicleTransportUsageQuerySchema>;

export const CALENDAR_OVERLAY_KINDS = ["shifts", "schedules", "visits", "oncall"] as const;
export type CalendarOverlayKind = (typeof CALENDAR_OVERLAY_KINDS)[number];

/** 重ね表示を引ける期間の上限（日数・両端を含む）。利用予定の口の上限と同じ */
export const CALENDAR_OVERLAY_MAX_DAYS = 62;

/** 重ね表示の期間（JST の日付・両端を含む）・種類（省略 = すべて）・事業所（省略 = 認可の範囲すべて・利用予定だけに効く） */
export const calendarOverlayQuerySchema = z
  .object({
    from: calendarDate,
    to: calendarDate,
    kinds: z.array(z.enum(CALENDAR_OVERLAY_KINDS)).min(1).optional(),
    facilityId: z.uuid("事業所の指定が正しくありません").optional(),
  })
  .superRefine((v, ctx) => {
    const days = calendarDaysBetween(v.from, v.to);
    if (days < 0) {
      ctx.addIssue({ code: "custom", path: ["to"], message: "期間の終わりは始まり以降にしてください" });
    } else if (days + 1 > CALENDAR_OVERLAY_MAX_DAYS) {
      ctx.addIssue({ code: "custom", path: ["to"], message: `期間は ${CALENDAR_OVERLAY_MAX_DAYS} 日以内にしてください` });
    }
  });
export type CalendarOverlayQuery = z.infer<typeof calendarOverlayQuerySchema>;

export const CALENDAR_GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/calendar.events.readonly",
] as const;

/** 連携の状態。`reauth_required` = Google で取り消された・期限切れ（テスト中は 7 日）→ 連携し直し */
export const CALENDAR_GOOGLE_CONNECTION_STATUSES = ["active", "reauth_required"] as const;
export type CalendarGoogleConnectionStatus = (typeof CALENDAR_GOOGLE_CONNECTION_STATUSES)[number];

export const CALENDAR_GOOGLE_LINK_DIRECTIONS = ["read"] as const;

/** 資格情報（OAuth のクライアント・KMS の鍵）が無い環境の文言。口は落とさずこれを返す */
export const CALENDAR_GOOGLE_UNAVAILABLE_MESSAGE = "Google との連携はまだ使えません";

/** state・PKCE の verifier・通知のトークンの形（32 バイトの base64url = 43 文字） */
export const CALENDAR_GOOGLE_STATE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/**
 * 同意の画面から戻ったときに渡すもの（state はサーバが本人・組織に結びつけて持っている）。
 * `code` は Google の認可コード（形は Google のもので、長さだけ縛る）。
 */
export const calendarGoogleCompleteSchema = z
  .object({
    state: z.string().regex(CALENDAR_GOOGLE_STATE_PATTERN, "連携の手続きが正しくありません"),
    code: z.string().min(1).max(2048),
  })
  .strict();
export type CalendarGoogleCompleteInput = z.infer<typeof calendarGoogleCompleteSchema>;

/** Google の予定を重ねて読む期間（JST の日付・両端を含む。Qaito の予定の一覧と同じ上限） */
export const calendarGoogleEventsQuerySchema = z
  .object({ from: calendarDate, to: calendarDate })
  .superRefine((v, ctx) => {
    const days = calendarDaysBetween(v.from, v.to);
    if (days < 0) {
      ctx.addIssue({ code: "custom", path: ["to"], message: "期間の終わりは始まり以降にしてください" });
    } else if (days + 1 > CALENDAR_LIST_MAX_DAYS) {
      ctx.addIssue({ code: "custom", path: ["to"], message: `期間は ${CALENDAR_LIST_MAX_DAYS} 日以内にしてください` });
    }
  });
export type CalendarGoogleEventsQuery = z.infer<typeof calendarGoogleEventsQuerySchema>;

/** トークンの応答（認可コードの交換・リフレッシュ）。`refresh_token` は交換のときだけ来る */
export const googleTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  refresh_token: z.string().min(1).optional(),
  scope: z.string().optional(),
  token_type: z.string().optional(),
});
export type GoogleTokenResponse = z.infer<typeof googleTokenResponseSchema>;

/** エラーの応答（OAuth: `{ error }` / Calendar API: `{ error: { code, errors: [{ reason }] } }`） */
export const googleErrorResponseSchema = z.object({
  error: z.union([
    z.string(),
    z.object({
      code: z.number().int().optional(),
      errors: z.array(z.object({ reason: z.string().optional() })).optional(),
    }),
  ]),
});

/** カレンダーの一覧の 1 件（`calendarList.list`） */
export const googleCalendarListEntrySchema = z.object({
  id: z.string().min(1).max(1024),
  summary: z.string().max(1000).optional(),
  summaryOverride: z.string().max(1000).optional(),
  backgroundColor: z.string().optional(),
  timeZone: z.string().optional(),
  primary: z.boolean().optional(),
  deleted: z.boolean().optional(),
});
export type GoogleCalendarListEntry = z.infer<typeof googleCalendarListEntrySchema>;

export const googleCalendarListResponseSchema = z.object({
  items: z.array(googleCalendarListEntrySchema).optional(),
  nextPageToken: z.string().optional(),
});

/** 予定の日時（終日は `date` = YYYY-MM-DD・時刻は `dateTime` = オフセット付き RFC 3339） */
export const googleEventTimeSchema = z.object({
  date: z.string().optional(),
  dateTime: z.string().optional(),
  timeZone: z.string().optional(),
});

/** 予定の 1 件（`events.list`・`singleEvents=true` で回に展開済み）。消えたものは `status: "cancelled"` だけが来ることがある */
export const googleEventSchema = z.object({
  id: z.string().min(1).max(1024),
  status: z.string().optional(),
  summary: z.string().optional(),
  location: z.string().optional(),
  htmlLink: z.string().optional(),
  updated: z.string().optional(),
  start: googleEventTimeSchema.optional(),
  end: googleEventTimeSchema.optional(),
});
export type GoogleEvent = z.infer<typeof googleEventSchema>;

export const googleEventsListResponseSchema = z.object({
  items: z.array(googleEventSchema).optional(),
  nextPageToken: z.string().optional(),
  nextSyncToken: z.string().optional(),
  timeZone: z.string().optional(),
});
export type GoogleEventsListResponse = z.infer<typeof googleEventsListResponseSchema>;

/** 変更の通知のチャンネル（`events.watch`）。`expiration` はミリ秒の文字列 */
export const googleWatchResponseSchema = z.object({
  id: z.string().min(1),
  resourceId: z.string().min(1),
  expiration: z.union([z.string(), z.number()]).optional(),
});
