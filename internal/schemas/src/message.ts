import type { SystemMemberAuthor } from "./system-members";
import { z } from "zod";
import {
  INLINE_VIEWABLE_CONTENT_TYPES,
  isBlockedFileName,
  isInlineViewableContentType as isFileInlineViewable,
  storedContentTypeFor,
  uploadMaxBytesFor,
} from "./file-policy";

export const channelTypeValues = ["public", "private", "dm", "group_dm"] as const;
export type ChannelType = (typeof channelTypeValues)[number];

export const channelSystemKeyValues = ["announce", "question", "chitchat", "liaison", "sharing", "qaito_updates"] as const;
export type ChannelSystemKey = (typeof channelSystemKeyValues)[number];

export const facilityChannelKeyValues = ["contact", "question", "chitchat", "job_report", "reception"] as const;
export type FacilityChannelKey = (typeof facilityChannelKeyValues)[number];

export const FACILITY_DEFAULT_CHANNEL_ROW = {
  type: "private",
  kind: "facility",
  facilityBound: true,
  facilityOpen: false,
  name: null,
  isSecret: false,
  broadcastRestricted: false,
} as const;

export const DEFAULT_CHANNELS: readonly { readonly systemKey: ChannelSystemKey; readonly name: string; readonly topic: string; readonly description: string; readonly broadcastRestricted: boolean }[] = [
  { systemKey: "announce", name: "001_全体連絡", topic: "全員への連絡・お知らせ", description: "全員に関わる連絡の場所です。アカウントのある全員が参加しています。", broadcastRestricted: true },
  { systemKey: "question", name: "002_質問・相談", topic: "困ったとき、分からないときに", description: "困ったとき、分からないときに聞く場所です。", broadcastRestricted: false },
  { systemKey: "chitchat", name: "003_雑談", topic: "仕事以外の話題もどうぞ", description: "気軽に話す場所です。", broadcastRestricted: false },
  { systemKey: "liaison", name: "004_事業所間連携", topic: "ほかの事業所への連絡・相談・応援のお願い", description: "事業所をまたいだ連絡・相談・応援のお願いの場所です。", broadcastRestricted: false },
  { systemKey: "sharing", name: "005_情報共有", topic: "事例・気づき・参考になる情報", description: "事例・気づき・参考になる情報を共有する場所です。", broadcastRestricted: false },
  { systemKey: "qaito_updates", name: "006_Qaito更新情報", topic: "新しい機能・メンテナンスのお知らせ", description: "Qaito の新しい機能・メンテナンスのお知らせが届く場所です。", broadcastRestricted: false },
];

export const channelKindValues = ["general", "facility"] as const;
export type ChannelKind = (typeof channelKindValues)[number];

export const notificationKindValues = ["mention", "reply", "reaction", "dm"] as const;
export type NotificationKind = (typeof notificationKindValues)[number];

export const messageEventTypeValues = [
  /** 投稿（本流・スレッドの返信。返信なら parent_id が付く） */
  "message_created",
  "message_updated",
  "message_deleted",
  "reaction_added",
  "reaction_removed",
  /** 既読が進んだ（チャンネル / スレッド）。**本人の接続にだけ**届く（別の端末の未読を揃えるため） */
  "read_updated",
  "typing",
  /** 「入力中」の取り下げ（送信した・画面を離れた）。届かなくても受けた画面が 7 秒で捨てる */
  "typing_stopped",
  /**
   * 自分あての通知（アクティビティ）が既読になった。**本人の接続にだけ**届く。チャンネル・スレッドを読んだとき
   * （そこへの通知が消える）とアクティビティで既読にしたときに、既読にした通知があればチャンネルごとに 1 件。
   * read_count はそのチャンネルで既読にした件数（画面はアクティビティの未読を取り直すか、この数だけ減らす）
   */
  "notifications_read",
  "notifications_created",
  /** チャンネルが作られた（見える人にだけ届く。非公開は作った人だけ） */
  "channel_created",
  /** 人の出入り（参加・退出・追加・除名・DM の作成）。target_user_id が出入りした人 */
  "membership_changed",
  /** 名前・トピック・公開範囲などの変更、アーカイブの解除 */
  "channel_updated",
  "channel_archived",
  /** チャンネルの削除（届いたら一覧から外す。以後そのチャンネルのイベントは来ない） */
  "channel_deleted",
  "favorite_updated",
  /** ハドル（音声通話）の人が増えた・減った・終わった。`participant_count` が今の人数（0 = 終わった）。見える人の全員に届く */
  "huddle_changed",
  /** 自分が通話に呼び出された。**呼ばれた本人の接続にだけ**届く。名前と残りの秒数は `GET /message/huddle-rings` で引く */
  "huddle_ring",
  /**
   * 呼び出しが終わった。呼ばれた本人の接続と、その通話に居る人の接続に届く。同じ `ring_id` の着信だけを止める。
   * `outcome` が無いのは、本人が別の通話に出たので鳴りやんだとき（本人にだけ届く）
   */
  "huddle_ring_end",
] as const;
export type MessageEventType = (typeof messageEventTypeValues)[number];

/**
 * SSE で流すイベント。**ID と種類だけ**（本文・氏名・ファイル名は載せない ── 受けた画面が API を引き直す）。
 * キーは snake_case（SSE の data の JSON）。
 */
export type MessageEvent = {
  type: MessageEventType;
  channel_id: string;
  /** message_* / reaction_* の対象の投稿 */
  message_id?: string;
  /** スレッドの返信（message_*）・スレッドの既読（read_updated）のとき、親の投稿 */
  parent_id?: string;
  /** 操作した人の userId（ジョブの予約送信では予約した人） */
  actor_id?: string;
  /** message_created で、会話の未読に数えない投稿（通話の 1 行）なら false。無ければ数える */
  counts_unread?: false;
  /** huddle_changed のとき、今ハドルに居る人の数（端末でなく人で数える。0 = 終わった） */
  participant_count?: number;
  /** membership_changed で出入りした人 */
  target_user_id?: string;
  /** membership_changed で出入りしたシステムのメンバー（招待・外す・自動の参加） */
  system_member_id?: string;
  /** notifications_read で、そのチャンネルの通知を既読にした件数 */
  read_count?: number;
  /** huddle_ring / huddle_ring_end の呼び出しの ID（続けて来た呼び出しと取り違えないため） */
  ring_id?: string;
  /** huddle_ring_end の結果 */
  outcome?: MessageHuddleRingOutcome;
  /** notifications_created・huddle_ring・huddle_ring_end の宛先（配る側だけが使う。本人の接続へ流すときは外す） */
  target_user_ids?: string[];
};

/**
 * 一覧の未読件数の上限。これ以上は数えない（数える行を `LIMIT` で打ち切る）。
 * `unreadCount === MESSAGE_UNREAD_COUNT_CAP` は「99 件を超えている」の意味で、画面は「99+」と出す。
 */
export const MESSAGE_UNREAD_COUNT_CAP = 100;

export const attachmentStatusValues = ["pending", "ready"] as const;
export type AttachmentStatus = (typeof attachmentStatusValues)[number];

/** 本文の最大文字数（DB CHECK: char_length(content) <= 4000） */
export const MESSAGE_CONTENT_MAX_LENGTH = 4000;
/** チャンネル名の最大文字数 */
export const CHANNEL_NAME_MAX_LENGTH = 80;
/** トピックの最大文字数（DB CHECK: char_length(topic) <= 250） */
export const CHANNEL_TOPIC_MAX_LENGTH = 250;
/** 1 投稿あたりの添付上限（現行 Slack クローン踏襲の初期値） */
export const MESSAGE_ATTACHMENT_MAX_COUNT = 10;

export function isWithinAttachmentSizeLimit(sizeBytes: number, contentType: string | null | undefined): boolean {
  return sizeBytes > 0 && sizeBytes <= uploadMaxBytesFor(storedContentTypeFor(contentType));
}

/**
 * 画面の中で開いて見てよい添付 MIME（`Content-Disposition: inline` を出してよいもの）。
 * 画像・PDF・動画・音声だけ（`./file-policy` の `INLINE_VIEWABLE_CONTENT_TYPES`）。テキスト・CSV・Office・zip・
 * 知らない形式は inline で配らない（中身は api 経由で文字として返す）。SVG・HTML は入れない。
 */
export const MESSAGE_ATTACHMENT_INLINE_CONTENT_TYPES = INLINE_VIEWABLE_CONTENT_TYPES;

export function isInlineViewableContentType(contentType: string): boolean {
  return isFileInlineViewable(contentType);
}

/** 中身を文字として返してよい添付 MIME（api が S3 から先頭だけ読んで文字列で返す） */
export const MESSAGE_ATTACHMENT_TEXT_CONTENT_TYPES = ["text/plain", "text/csv"] as const;

export function isTextPreviewContentType(contentType: string): boolean {
  return (MESSAGE_ATTACHMENT_TEXT_CONTENT_TYPES as readonly string[]).includes(contentType);
}

/** 文字として返す先頭のバイト数（これを超える分は切って `truncated` を立てる） */
export const MESSAGE_ATTACHMENT_TEXT_PREVIEW_MAX_BYTES = 256 * 1024;

export const MESSAGE_EMOJI_MAX_BYTES = 256 * 1024;
/** 一覧で画像の URL を署名する件数の上限（使われた回数の多い順。署名はサーバー内の計算だけで S3 を往復しない） */
export const MESSAGE_EMOJI_SIGNED_LIST_MAX = 500;
/** 一覧の画像の URL の期限（秒）。ピッカーを開いている間に切れない長さ（GET の署名の範囲 300〜3600 の上限） */
export const MESSAGE_EMOJI_IMAGE_URL_EXPIRES_SEC = 3600;
/** 絵文字の画像の種類 ↔ S3 キーの拡張子（キーはサーバーが作る。配信の Content-Type はキーの拡張子から強制する） */
export const MESSAGE_EMOJI_EXTENSIONS: Readonly<Record<(typeof MESSAGE_EMOJI_CONTENT_TYPES)[number], string>> = {
  "image/png": "png",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
export const MESSAGE_EMOJI_CONTENT_TYPES = ["image/png", "image/gif", "image/jpeg", "image/webp"] as const;
const MESSAGE_EMOJI_CONTENT_TYPE_SET = new Set<string>(MESSAGE_EMOJI_CONTENT_TYPES);

export function isAllowedEmojiContentType(contentType: string): boolean {
  return MESSAGE_EMOJI_CONTENT_TYPE_SET.has(contentType);
}

/**
 * DB に保存・照合する文字列は NUL（U+0000）を受けない。Postgres の text は NUL を保持できず、
 * 通すと INSERT / 検索が DB エラー（500）になる。入力の誤りとして 400 で返す。
 */
function pgText<T extends z.ZodString>(schema: T) {
  return schema.refine((v) => !v.includes("\u0000"), { message: "使用できない文字が含まれています" });
}

/** カスタム絵文字名: 1〜60 文字、空白と `:` を含まない */
export const emojiNameSchema = pgText(
  z
    .string()
    .min(1)
    .max(60)
    .regex(/^[^\s:]+$/, "空白と「:」は使用できません"),
);

const uuidField = z.string().uuid();
const isoDatetimeField = z.string().datetime({ offset: true }).or(z.string().datetime());

/** POST /message/channels（DM / グループ DM は createDmSchema を使う） */
export const createChannelSchema = z
  .object({
    type: z.enum(["public", "private"]).default("public"),
    name: pgText(z.string().trim().min(1).max(CHANNEL_NAME_MAX_LENGTH)),
    description: pgText(z.string().max(2000)).nullable().optional(),
    topic: pgText(z.string().max(CHANNEL_TOPIC_MAX_LENGTH)).nullable().optional(),
    isSecret: z.boolean().optional().default(false),
    broadcastRestricted: z.boolean().optional().default(false),
    facilityId: uuidField.nullable().optional(),
  })
  .refine((v) => v.type === "private" || !v.isSecret, {
    message: "シークレットは非公開チャンネルのみ設定できます",
    path: ["isSecret"],
  });
export type CreateChannelInput = z.infer<typeof createChannelSchema>;

/** POST /message/channels/dm（DM / グループ DM の get-or-create） */
export const createDmSchema = z.object({
  userIds: z.array(uuidField).min(1).max(20),
  facilityId: uuidField.optional(),
});
export type CreateDmInput = z.infer<typeof createDmSchema>;

/**
 * POST /message/channels/:id/members。`userId` 省略 = 自分が参加。
 * null・数値・UUID でない値は 400（自分の参加に倒さない。AI が変な値を出したときに黙って参加させない）。
 */
export const addMemberSchema = z.object({
  userId: uuidField.optional(),
});
export type AddMemberInput = z.infer<typeof addMemberSchema>;

export const addChannelSystemMemberSchema = z.object({
  systemMemberId: uuidField,
});
export type AddChannelSystemMemberInput = z.infer<typeof addChannelSystemMemberSchema>;

/**
 * チャンネルに参加しているシステムのメンバー（GET /message/channels/:channelId/system-members）。
 * 人の参加者の一覧・人数には混ぜない（画面は「システム」の印つきの段で描く）。@ の候補もこの一覧から出す。
 * `via`: invited = 招待の行 / default-channel = 既定のチャンネル（全員参加とみなす）/ dm = DM・グループ DM（居るとみなす）
 */
export type MessageChannelSystemMember = {
  id: string;
  name: string;
  /** null なら同梱の既定の顔 */
  iconUrl: string | null;
  /** 既定のメンバー（旧い言葉 `@CoCo`・`@qaito` が当たる先） */
  isDefault: boolean;
  via: "invited" | "default-channel" | "dm";
};

/** 招待の候補（GET /message/system-members・Piazza に入れる有効なメンバー） */
export type MessageInvitableSystemMember = { id: string; name: string; iconUrl: string | null; isDefault: boolean };

/**
 * PATCH /message/channels/:id
 *
 * `type` は公開 → 非公開の一方向だけ（非公開を公開に戻すと、招待した人以外にも過去ログが見える）。
 * 非公開にした時点で、投稿したことがある人・既読を付けた人・作成者・操作した人がメンバーになる。
 */
export const updateChannelSchema = z
  .object({
    name: pgText(z.string().trim().min(1).max(CHANNEL_NAME_MAX_LENGTH)).optional(),
    description: pgText(z.string().max(2000)).nullable().optional(),
    topic: pgText(z.string().max(CHANNEL_TOPIC_MAX_LENGTH)).nullable().optional(),
    broadcastRestricted: z.boolean().optional(),
    type: z.literal("private").optional(),
    isSecret: z.boolean().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: "変更する項目がありません" });
export type UpdateChannelInput = z.infer<typeof updateChannelSchema>;

/**
 * PATCH /message/channels/:id/place（置き場を移す）。`facilityId: null` = 組織共通へ、事業所の id = その事業所へ。
 * 普通のチャンネル（public / private）だけ。移す先の事業所が本人の事業所の範囲に入っていること（core）
 */
export const moveChannelPlaceSchema = z.object({
  facilityId: uuidField.nullable(),
});
export type MoveChannelPlaceInput = z.infer<typeof moveChannelPlaceSchema>;

/** 事業所の列の本人の並びに保存できる事業所の数の上限 */
export const MESSAGE_FACILITY_ORDER_MAX = 200;

export const setMessageFacilityOrderSchema = z.object({
  facilityIds: z.array(uuidField).max(MESSAGE_FACILITY_ORDER_MAX),
});
export type SetMessageFacilityOrderInput = z.infer<typeof setMessageFacilityOrderSchema>;

/** GET /message/channels/:id/place-preview?to=org|{facilityId}（移すとどうなるか・読むだけ） */
export const channelPlacePreviewQuerySchema = z.object({
  to: z.union([z.literal("org"), uuidField]),
});

/**
 * 一覧・未読のまとめ・アクティビティを事業所で絞る（Piazza の事業所の列）。指定すると「組織共通 + その事業所 + DM」だけ。
 * 省くと絞らない（API・MCP・QaitoChat）。事業所の範囲の外の事業所は FORBIDDEN NOT_IN_FACILITY
 */
export const facilityFilterQuerySchema = z.object({
  facilityId: uuidField.optional(),
});

export const directoryQuerySchema = facilityFilterQuerySchema.extend({
  channelId: uuidField.optional(),
});
export type MessageDirectoryQuery = z.infer<typeof directoryQuerySchema>;

/**
 * POST /message/channels/facility（事業所の既定のチャンネルの get-or-create・冪等）。`key` を省くと事業所連絡（前の呼び方のまま動く）
 */
export const createFacilityChannelSchema = z.object({
  facilityId: uuidField,
  key: z.enum(facilityChannelKeyValues).optional(),
});
export type CreateFacilityChannelInput = z.infer<typeof createFacilityChannelSchema>;

const queryBoolean = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === true || v === "true" || v === "1"));

/** GET /message/channels のクエリ */
export const MESSAGE_CHANNEL_LIST_ALL_CAP = 1000;

export const listChannelsQuerySchema = z.object({
  /** 事業所で絞る（`facilityFilterQuerySchema` と同じ）。返すのは組織共通 + その事業所 + 自分の DM・グループ DM */
  facilityId: uuidField.optional(),
  includeArchived: queryBoolean,
  /** 省くと見える物を全部（`MESSAGE_CHANNEL_LIST_ALL_CAP` まで）。渡すときは 200 まで */
  limit: z.coerce.number().int().positive().max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});
export type ListChannelsQueryInput = z.infer<typeof listChannelsQuerySchema>;

export const idParamSchema = z.object({ id: uuidField });

/** POST /message/channels/:id/messages */
export const createMessageSchema = z
  .object({
    content: pgText(z.string().max(MESSAGE_CONTENT_MAX_LENGTH)).default(""),
    parentId: uuidField.nullable().optional(),
    broadcastToChannel: z.boolean().optional().default(false),
    attachmentIds: z.array(uuidField).max(MESSAGE_ATTACHMENT_MAX_COUNT).optional().default([]),
  })
  .refine((v) => v.content.trim().length > 0 || v.attachmentIds.length > 0, {
    message: "本文または添付が必要です",
    path: ["content"],
  })
  .refine((v) => !v.broadcastToChannel || v.parentId != null, {
    message: "全体通知はスレッド返信のみ設定できます",
    path: ["broadcastToChannel"],
  });
export type CreateMessageInput = z.infer<typeof createMessageSchema>;

/** PATCH /message/messages/:id */
export const updateMessageSchema = z.object({
  content: pgText(z.string().trim().min(1).max(MESSAGE_CONTENT_MAX_LENGTH)),
});
export type UpdateMessageInput = z.infer<typeof updateMessageSchema>;

/** GET /message/channels/:id/messages のクエリ（チャンネル本流 or スレッド） */
export const listMessagesQuerySchema = z.object({
  parentId: uuidField.optional(),
  before: isoDatetimeField.optional(),
  after: isoDatetimeField.optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
});
export type ListMessagesQueryInput = z.infer<typeof listMessagesQuerySchema>;

export const messageTypingSchema = z.object({
  parentId: uuidField.nullish(),
  stopped: z.boolean().optional(),
});
export type MessageTypingInput = z.infer<typeof messageTypingSchema>;
export const activeDaysQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});
export type ActiveDaysQueryInput = z.infer<typeof activeDaysQuerySchema>;
/** その月に投稿（本流 + 「チャンネルにも投稿」した返信・削除済みを除く）のある日。days は JST の YYYY-MM-DD の昇順 */
export type MessageActiveDaysView = { month: string; days: string[] };

export const reactionSchema = z.object({
  emoji: pgText(z.string().min(1).max(64)),
});
export type ReactionInput = z.infer<typeof reactionSchema>;

export const searchQuerySchema = z.object({
  q: pgText(z.string().min(1).max(200)),
  channelId: uuidField.optional(),
  userId: uuidField.optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hasAttachment: queryBoolean,
  /** 事業所で絞る（`facilityFilterQuerySchema` と同じ） */
  facilityId: uuidField.optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});
export type SearchQueryInput = z.infer<typeof searchQuerySchema>;

/** POST /message/channels/:id/attachments（2 フェーズ第 1 フェーズ） */
export const attachmentUploadUrlSchema = z
  .object({
    fileName: pgText(z.string().min(1).max(255)),
    contentType: z.string().max(255),
    sizeBytes: z.number().int().positive(),
  })
  .refine((v) => !isBlockedFileName(v.fileName), {
    message: "この種類のファイルは送れません",
    path: ["fileName"],
  })
  .refine((v) => isWithinAttachmentSizeLimit(v.sizeBytes, v.contentType), {
    message: "ファイルサイズが上限を超えています",
    path: ["sizeBytes"],
  });
export type AttachmentUploadUrlInput = z.infer<typeof attachmentUploadUrlSchema>;

/**
 * GET /message/attachments/:id/url のクエリ。
 * `inline` = 画面の中で開く用（許可した MIME だけ。それ以外は 400）、`attachment` = ダウンロード用。
 * 省略時は従来どおり（画像は inline、それ以外は attachment）。
 */
export const attachmentDownloadQuerySchema = z.object({
  disposition: z.enum(["inline", "attachment"]).optional(),
});
export type AttachmentDownloadQueryInput = z.infer<typeof attachmentDownloadQuerySchema>;

export const createScheduledMessageSchema = z.object({
  content: pgText(z.string().trim().min(1).max(MESSAGE_CONTENT_MAX_LENGTH)),
  parentId: uuidField.nullable().optional(),
  scheduledFor: isoDatetimeField,
});
export type CreateScheduledMessageInput = z.infer<typeof createScheduledMessageSchema>;

export const createReminderSchema = z
  .object({
    messageId: uuidField.nullable().optional(),
    note: pgText(z.string().max(2000)).nullable().optional(),
    remindAt: isoDatetimeField,
  })
  .refine((v) => v.messageId != null || (v.note != null && v.note.trim().length > 0), {
    message: "対象の投稿またはメモが必要です",
    path: ["note"],
  });
export type CreateReminderInput = z.infer<typeof createReminderSchema>;

export const createCustomEmojiSchema = z
  .object({
    name: emojiNameSchema,
    contentType: z.string().min(1).max(255),
    sizeBytes: z.number().int().positive(),
  })
  .refine((v) => isAllowedEmojiContentType(v.contentType), {
    message: "許可されていない画像形式です（png/gif/jpeg/webp のみ）",
    path: ["contentType"],
  })
  .refine((v) => v.sizeBytes > 0 && v.sizeBytes <= MESSAGE_EMOJI_MAX_BYTES, {
    message: "画像サイズが上限を超えています",
    path: ["sizeBytes"],
  });
export type CreateCustomEmojiInput = z.infer<typeof createCustomEmojiSchema>;

/**
 * 「後で」「リマインダー」の一覧タブ。既定は `open`（未完了のみ）で、
 * 従来の「未完了だけ返す」挙動と後方互換になる。
 */
export const listStatusValues = ["open", "done", "all"] as const;
export type ListStatus = (typeof listStatusValues)[number];

export const listStatusQuerySchema = z.object({
  status: z.enum(listStatusValues).optional(),
  facilityId: uuidField.optional(),
});
export type ListStatusQueryInput = z.infer<typeof listStatusQuerySchema>;

/** GET /message/threads — 自分が参加している（立てた or 返信した）スレッドの続き。 */
export const threadsQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  facilityId: uuidField.optional(),
  includeReplies: queryBoolean,
});
export type ThreadsQueryInput = z.infer<typeof threadsQuerySchema>;
/** `includeReplies` を付けたときの 1 ページのスレッドの本数（上限も同じ） */
export const THREADS_WITH_REPLIES_PAGE = 10;
/** 同梱する返信の数（未読が無いとき） */
export const THREAD_PREVIEW_REPLIES = 3;
/** 同梱する返信の数の上限（未読が多いとき・最初の未読から） */
export const THREAD_PREVIEW_REPLIES_MAX = 20;

/** POST /message/threads/read — 自分のスレッドの既読をまとめて進める（スレッドの画面が、画面に出たスレッドを 1 回で） */
export const THREADS_READ_MAX = 20;
export const markThreadsReadSchema = z.object({
  parentIds: z.array(uuidField).min(1).max(THREADS_READ_MAX),
});
export type MarkThreadsReadInput = z.infer<typeof markThreadsReadSchema>;

export const attachmentKindValues = ["all", "image", "other"] as const;
export type AttachmentKind = (typeof attachmentKindValues)[number];

/** GET /message/attachments — 可視チャンネルで共有された添付の一覧。 */
export const attachmentsQuerySchema = z.object({
  channelId: uuidField.optional(),
  kind: z.enum(attachmentKindValues).optional(),
  q: pgText(z.string().max(200)).optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  facilityId: uuidField.optional(),
});
export type AttachmentsQueryInput = z.infer<typeof attachmentsQuerySchema>;

/** ステータスの短い文の上限（プロフィールとディレクトリの 1 行に収まる長さ） */
export const MESSAGE_STATUS_TEXT_MAX = 40;
/** ステータスの絵文字の上限（肌の色・合成の絵文字を含めて 1 つ分） */
export const MESSAGE_STATUS_EMOJI_MAX = 16;
/** 通知を止める時間帯の時刻（JST の "HH:MM"） */
const quietTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
/**
 * アクティビティに何を出すかの個人設定。端末ではなく**アカウント**に紐づく
 * （共有端末で入れ替わらない）。
 */
export const updateMessageUserPrefsSchema = z
  .object({
    showMention: z.boolean().optional(),
    showReply: z.boolean().optional(),
    showReaction: z.boolean().optional(),
    showBroadcast: z.boolean().optional(),
    /** ステータスの絵文字（空文字 = 外す） */
    statusEmoji: z.string().trim().max(MESSAGE_STATUS_EMOJI_MAX).optional(),
    /** ステータスの短い文（空文字 = 外す） */
    statusText: z.string().trim().max(MESSAGE_STATUS_TEXT_MAX).optional(),
    /** スマートフォンへの push を受け取るか（アクティビティの行は止めない） */
    pushEnabled: z.boolean().optional(),
    /** push を止める時間帯（JST の "HH:MM"。日をまたいでよい）。始まりと終わりは一緒に送る。null は「無し」 */
    quietStart: quietTimeSchema.nullable().optional(),
    quietEnd: quietTimeSchema.nullable().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: "変更する項目がありません",
  })
  .refine(
    (v) =>
      (v.quietStart === undefined && v.quietEnd === undefined) ||
      (v.quietStart === null && v.quietEnd === null) ||
      (typeof v.quietStart === "string" && typeof v.quietEnd === "string" && v.quietStart !== v.quietEnd),
    { message: "時間帯は始まりと終わりを一緒に、違う時刻で指定してください" },
  );
export type UpdateMessageUserPrefsInput = z.infer<typeof updateMessageUserPrefsSchema>;

/**
 * all = すべて（既定）/ direct = 自分あて（@自分・返信・DM）だけ。@channel・グループ・事業所の展開では届かない /
 * none = ミュート（通知の行も push も作らない。未読の件数は残る）
 */
export const messageNotifyLevelValues = ["all", "direct", "none"] as const;
export type MessageNotifyLevel = (typeof messageNotifyLevelValues)[number];
export const setChannelNotifyLevelSchema = z.object({ level: z.enum(messageNotifyLevelValues) });
export type SetChannelNotifyLevelInput = z.infer<typeof setChannelNotifyLevelSchema>;

/** 本人にだけ見える呼び名の上限（サイドバーの 1 行に収まる長さ） */
export const MESSAGE_DM_NICKNAME_MAX = 40;
/** null か空文字 = 外す（参加者の名前を並べる表示に戻す） */
export const setChannelNicknameSchema = z.object({
  nickname: pgText(z.string().trim().max(MESSAGE_DM_NICKNAME_MAX)).nullable(),
});
export type SetChannelNicknameInput = z.infer<typeof setChannelNicknameSchema>;

/**
 * true = 付ける・false = 外す。付けたチャンネルは、チャンネル列のその節の中で上に来る（お気に入りだけの節は作らない）。
 * 並びは pure の `sectionsForFacility` / `withUnreadSection` が決める
 */
export const setChannelFavoriteSchema = z.object({ favorite: z.boolean() });
export type SetChannelFavoriteInput = z.infer<typeof setChannelFavoriteSchema>;

/** 自分がミュートしている人（その人が起こした通知はアクティビティにも push にも出さない。投稿は見える） */
export type MessageMutedUserView = { userId: string; name: string | null; mutedAt: string };

/** following = 新しい返信の通知が届くか / explicit = 本人が押した設定か（false なら親の投稿者・返信した人としての自動） */
export type MessageThreadFollowView = { parentId: string; following: boolean; explicit: boolean };
export const setThreadFollowSchema = z.object({ following: z.boolean() });
export type SetThreadFollowInput = z.infer<typeof setThreadFollowSchema>;

export const MESSAGE_BULK_CHANNEL_MAX = 100;
export const bulkChannelChangeValues = ["archive", "unarchive", "restrict-broadcast", "allow-broadcast"] as const;
export type BulkChannelChange = (typeof bulkChannelChangeValues)[number];
export const bulkChannelUpdateSchema = z.object({
  channelIds: z.array(uuidField).min(1).max(MESSAGE_BULK_CHANNEL_MAX),
  change: z.enum(bulkChannelChangeValues),
});
export type BulkChannelUpdateInput = z.infer<typeof bulkChannelUpdateSchema>;
/** done = 変えた（もう同じ状態だったものも含む）/ skipped = 見えない・DM・名前がぶつかる等で変えられなかったもの */
/** 同じ組織の人の顔写真の版（写真のある人だけ。版は写真の鍵の最後の部分・`?v=` に使う） */
export type MessagePersonPhotoView = { userId: string; version: string };
/** 顔写真の署名 URL（短い期限。画面へは Piazza のサーバーが画像だけを中継する） */
export type MessagePhotoTicket = { url: string };
export type MessageBulkChannelResultView = { done: string[]; skipped: { channelId: string; reason: string }[] };

/** チャンネル。事業所チャンネルの `name` は事業所名（表示時に引く。コピーしない） */
export type MessageChannelView = {
  id: string;
  systemKey?: ChannelSystemKey | null;
  organizationId: string;
  type: ChannelType;
  kind: ChannelKind;
  /** 置き場の事業所（NULL = 組織共通・DM）。事業所の全員のチャンネルと、事業所に置いた普通のチャンネル */
  facilityId: string | null;
  /** 置き場の事業所の名前（facilityId が無い・事業所が消えたときは null） */
  facilityName: string | null;
  /**
   * 事業所の既定のチャンネルの種類。`contact` = 事業所連絡・`job_report` = マイジョブ報告。事業所の全員のチャンネル以外は null。
   * 古いクライアントは知らないので省略可（無ければ普通のチャンネル。kind='facility' で無いときは事業所連絡）
   */
  facilityKey?: FacilityChannelKey | null;
  dmKey: string | null;
  name: string | null;
  description: string | null;
  topic: string | null;
  broadcastRestricted: boolean;
  isSecret: boolean;
  createdBy: string | null;
  archivedAt: string | null;
  /** アーカイブした人（0497 より前のアーカイブ・退職で消えた人は null） */
  archivedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

/** チャンネル一覧の 1 行（自分から見た参加・未読） */
export type MessageChannelListItem = MessageChannelView & {
  isMember: boolean;
  canSelfJoin: boolean;
  unreadCount: number;
  /** チャンネル本流の最後の投稿の時刻（投稿が無ければ null） */
  lastMessageAt: string | null;
  /** DM / グループ DM の参加者（参加した順）。DM 以外は null */
  dmMembers: { userId: string; name: string }[] | null;
  /** 自分の通知の段（設定が無ければ "all"） */
  notifyLevel: MessageNotifyLevel;
  /** グループ DM に自分が付けた呼び名（本人にだけ見える）。付けていない・グループ DM 以外は null */
  nickname: string | null;
  /** 自分のお気に入り（本人にだけ見える印）。付けたチャンネルは、その節の中で上に来る */
  isFavorite: boolean;
  mentionCount: number;
  /** アーカイブした人の名前（アーカイブ済みのときだけ・分からなければ null） */
  archivedByName: string | null;
  /** 進行中のハドル（音声通話）に居る人の数（端末でなく人で数える）。通話していなければ 0 */
  huddleParticipantCount: number;
};

export type MessageChannelMemberView = { userId: string; name: string; joinedAt: string };

export const messageAuthorKindValues = ["user", "qaito", "system"] as const;
export type MessageAuthorKind = (typeof messageAuthorKindValues)[number];

/** DB の値を発言者の種類に絞る（知らない値は人の投稿） */
export function toMessageAuthorKind(v: unknown): MessageAuthorKind {
  return v === "qaito" || v === "system" ? v : "user";
}

export const MESSAGE_SYSTEM_SOURCES = ["phone", "release_note", "reception", "job_report", "webhook", "place_member", "huddle"] as const;
export type MessageSystemSource = (typeof MESSAGE_SYSTEM_SOURCES)[number];

/**
 * DB の値を出どころに絞る（system 以外・知らない値は null）。
 * システムのメンバーの主体では、頼んだモジュールの slug（`job-report`）から出どころ（`job_report`）を引くのにも使う
 * （slug の `-` は出どころの `_` に読み替える）
 */
export function toMessageSystemSource(v: unknown): MessageSystemSource | null {
  const key = typeof v === "string" ? v.replace(/-/g, "_") : v;
  return (MESSAGE_SYSTEM_SOURCES as readonly unknown[]).includes(key) ? (key as MessageSystemSource) : null;
}

/**
 * 返りの出どころ（REST・画面の view）を作る 1 本。ストアに出ている古い Piazza の殻（1.1.1 まで）は、殻に焼き込んだ表で
 * 名前・顔・印を引くので、知らない出どころ（place_member・webhook・huddle）は名前が空・人の顔になる。古い殻が知っている出どころに寄せ、
 * 本当の出どころは `systemOrigin` で返す（新しい殻・Web の Piazza はこちらを先に見る）。DB の source・検索・重複の止め・AI の文脈は
 * 寄せない（DB の値のまま）。寄せ先は古い殻での見え方がリリースの知らせと同じ「CoCo・CoCo の顔・お知らせ」になる物
 */
const LEGACY_WIRE_SOURCE: Partial<Record<MessageSystemSource, MessageSystemSource>> = { place_member: "release_note", webhook: "release_note", huddle: "release_note" };
export function toWireSystemSource(v: unknown): { systemSource: MessageSystemSource | null; systemOrigin: MessageSystemSource | null } {
  const origin = toMessageSystemSource(v);
  return { systemSource: origin === null ? null : (LEGACY_WIRE_SOURCE[origin] ?? origin), systemOrigin: origin };
}

export const postSystemNoticeSchema = z.object({
  channelId: z.string().uuid(),
  content: pgText(z.string().trim().min(1).max(MESSAGE_CONTENT_MAX_LENGTH)),
  source: z.enum(MESSAGE_SYSTEM_SOURCES).optional(),
  /** 出どころの行（電話受付なら受電 ID） */
  sourceId: z.string().uuid(),
});
export type PostSystemNoticeInput = z.infer<typeof postSystemNoticeSchema>;

/** Webhook の名前の上限（DB の CHECK と同じ） */
export const MESSAGE_WEBHOOK_NAME_MAX_LENGTH = 40;
/** 1 つのチャンネルに置ける Webhook の数 */
export const MESSAGE_WEBHOOKS_PER_CHANNEL_MAX = 20;
/** 外からの投稿の本文（HTTP の body）の上限 */
export const MESSAGE_WEBHOOK_BODY_MAX_BYTES = 64 * 1024;
/** URL のトークンの形（256 bit の乱数の小文字 hex） */
export const MESSAGE_WEBHOOK_TOKEN_PATTERN = /^[0-9a-f]{64}$/;

export const messageWebhookStatusValues = ["active", "paused"] as const;
export type MessageWebhookStatus = (typeof messageWebhookStatusValues)[number];

const messageWebhookNameSchema = pgText(z.string().trim().min(1).max(MESSAGE_WEBHOOK_NAME_MAX_LENGTH));

/** Webhook を作る（宛先のチャンネルはパスで決まる） */
export const createMessageWebhookSchema = z.object({ name: messageWebhookNameSchema });
export type CreateMessageWebhookInput = z.infer<typeof createMessageWebhookSchema>;

/** 名前を変える・止める（`paused`）・再開する（`active`） */
export const updateMessageWebhookSchema = z
  .object({ name: messageWebhookNameSchema.optional(), status: z.enum(messageWebhookStatusValues).optional() })
  .refine((v) => v.name !== undefined || v.status !== undefined, { message: "変更する項目がありません" });
export type UpdateMessageWebhookInput = z.infer<typeof updateMessageWebhookSchema>;

/** Webhook の設定。URL は載せない（作った・作り直した応答だけが持つ） */
export type MessageWebhookView = {
  id: string;
  channelId: string;
  name: string;
  status: MessageWebhookStatus;
  /** トークンの頭の 8 字（どの URL かを見分ける） */
  tokenPrefix: string;
  /** 作った人（退職・削除は null） */
  createdBy: MessageAuthor | null;
  /** 今の URL で最後に投稿が入った時刻（1 分単位・まだ無ければ null） */
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** 作った・URL を作り直したときの応答。`url` はこの 1 回だけ返す（あとから見る口は無い） */
export type MessageWebhookWithUrl = MessageWebhookView & { url: string };

/** 1 つのハドルに入れる人数 */
export const MESSAGE_HUDDLE_PARTICIPANTS_MAX = 30;
/** 1 つの組織で同時に開けるハドルの数 */
export const MESSAGE_HUDDLES_PER_ORG_MAX = 20;
/** 1 人が同時に入れる端末の数 */
export const MESSAGE_HUDDLE_DEVICES_PER_USER_MAX = 3;

export const messageHuddleClientKindValues = ["web", "desktop", "ios", "android"] as const;
export type MessageHuddleClientKind = (typeof messageHuddleClientKindValues)[number];

export const joinMessageHuddleSchema = z.object({ clientKind: z.enum(messageHuddleClientKindValues) });
export type JoinMessageHuddleInput = z.infer<typeof joinMessageHuddleSchema>;
/** 自分あてに今鳴っている呼び出しの条件。スマホが申告すると、着信を止めている間は空を返す（省けば全部） */
export const listMessageHuddleRingsQuerySchema = z.object({ clientKind: z.enum(messageHuddleClientKindValues).optional() });
export type ListMessageHuddleRingsQuery = z.infer<typeof listMessageHuddleRingsQuerySchema>;
/** GET /message/permission-context。スマホが自分の種類を付けると、`phoneRings` がその種類の端末の答えになる */
export const messagePermissionContextQuerySchema = listMessageHuddleRingsQuerySchema;
export type MessagePermissionContextQuery = ListMessageHuddleRingsQuery;

/** 出る端末（1 人が何台かで入れるので、参加の行の ID で指す） */
export const leaveMessageHuddleSchema = z.object({ participantId: z.string().uuid() });
export type LeaveMessageHuddleInput = z.infer<typeof leaveMessageHuddleSchema>;

/** 入れない・続けられない理由（応答の `code`） */
export const messageHuddleErrorCodeValues = [
  /** 1 つのハドルの人数の上限 */
  "HUDDLE_FULL",
  /** 組織の同時のハドルの上限 */
  "HUDDLE_LIMIT",
  /** 1 人の同時の端末の上限 */
  "HUDDLE_DEVICE_LIMIT",
  /** 入る途中で終わった・外された（もう一度押せば入れる） */
  "HUDDLE_ENDED",
  /** 音声の中継が混み合っている */
  "HUDDLE_BUSY",
  /** 音声の中継が使えない */
  "HUDDLE_UNAVAILABLE",
  /** 一度に呼び出せる人数を超えた（30 − 今居る人） */
  "HUDDLE_RING_TOO_MANY",
  /** スマホからの通話を運営が止めている（`messageHuddleSwitchValues` の `mobile_stopped`） */
  "HUDDLE_MOBILE_STOPPED",
] as const;
export type MessageHuddleErrorCode = (typeof messageHuddleErrorCodeValues)[number];

export const messageHuddleSwitchValues = [
  /** 動いている */
  "running",
  /** スマホの着信だけ止める（開いている間も鳴らさない。アプリを開けば通話に入れる） */
  "ring_stopped",
  /** スマホの着信も、スマホから通話に入るのも止める */
  "mobile_stopped",
] as const;
export type MessageHuddleSwitch = (typeof messageHuddleSwitchValues)[number];
export const MESSAGE_HUDDLE_SWITCH_REASON_MAX = 500;
/** `from` = 画面に出ていた今の値（先にほかの人が変えていたら書かない） */
export const setMessageHuddleSwitchSchema = z.object({
  from: z.enum(messageHuddleSwitchValues),
  to: z.enum(messageHuddleSwitchValues),
  reason: z.string().trim().min(1).max(MESSAGE_HUDDLE_SWITCH_REASON_MAX),
});

/** ハドルに居る端末（同じ人が何台かで入ると、その数だけ並ぶ。顔は userId でまとめる） */
export type MessageHuddleParticipantView = {
  /** 参加の行の ID */
  id: string;
  userId: string;
  name: string;
  clientKind: MessageHuddleClientKind;
  joinedAt: string;
};

export type MessageHuddleView = {
  id: string;
  channelId: string;
  /** 始めた人（退職・削除は null） */
  startedBy: string | null;
  startedAt: string;
  participants: MessageHuddleParticipantView[];
  /** 呼び出した人と結果（人ごとに一番新しい 1 件・出た人は participants に居るので載らない）。今その通話に居る人にだけ返す（ほかの人には空） */
  rings: MessageHuddleRingView[];
};

/** 鳴る秒数 */
export const MESSAGE_HUDDLE_RING_SECONDS = 30;
/** 「出る」を押してから入り終わるまで待つ秒数（この間は「出ませんでした」にしない） */
export const MESSAGE_HUDDLE_RING_ANSWERING_SECONDS = 15;
/** 鳴り終わってから「出ませんでした」にするまでの余裕の秒数（終わり際に押した「出る」が届くのを待つ） */
export const MESSAGE_HUDDLE_RING_GRACE_SECONDS = 3;
/** `@channel` を制限したチャンネルで、これ以上の人数を呼ぶには `@channel` を打てる人でなければならない */
export const MESSAGE_HUDDLE_RING_BROADCAST_COUNT = 6;
/** 同じ人が同じ人を呼べる回数と、数える分（出た呼び出しは数えない） */
export const MESSAGE_HUDDLE_RING_REPEAT_LIMIT = { count: 3, minutes: 10 } as const;

export const messageHuddleRingOutcomeValues = ["answered", "declined", "missed", "cancelled"] as const;
export type MessageHuddleRingOutcome = (typeof messageHuddleRingOutcomeValues)[number];

/** 呼び出す人（投稿欄の @ の候補から選ぶ） */
export const ringMessageHuddleSchema = z.object({ userIds: z.array(z.string().uuid()).min(1).max(MESSAGE_HUDDLE_PARTICIPANTS_MAX) });
export type RingMessageHuddleInput = z.infer<typeof ringMessageHuddleSchema>;

/** 取り消す人（省くと、鳴っている全員） */
export const cancelMessageHuddleRingSchema = z.object({ userIds: z.array(z.string().uuid()).min(1).max(MESSAGE_HUDDLE_PARTICIPANTS_MAX).optional() });
export type CancelMessageHuddleRingInput = z.infer<typeof cancelMessageHuddleRingSchema>;

/** 断る呼び出し（同じ会話から続けて来た次の呼び出しを断らないよう、ID で指す） */
export const declineMessageHuddleRingSchema = z.object({ ringId: z.string().uuid() });
export type DeclineMessageHuddleRingInput = z.infer<typeof declineMessageHuddleRingSchema>;

/** 着信の鍵で見る・応答する・断れる、呼んでからの秒数（鳴る秒数に、押してから届くまでの余裕を足した物） */
export const MESSAGE_HUDDLE_RING_KEY_SECONDS = 45;
/** 着信の鍵の応答。`answerId` は端末が 1 件の着信に 1 つ作る（同じ ID のやり直しは同じ席に戻る） */
export const answerKeyedHuddleRingSchema = z.object({ answerId: z.string().uuid() });
/** 着信の鍵で出た席を抜ける。応答の返事を受け取れなかった端末は `participantId` を知らない */
export const leaveKeyedHuddleRingSchema = answerKeyedHuddleRingSchema.extend({ participantId: z.string().uuid().optional() });
/** 着信の鍵で見る 1 件。`answering` = 本人のどれかの端末が入る途中・`missed` = 鳴り終わった（少しの間はまだ出られる） */
export type KeyedHuddleRingView = {
  /** 呼んだ人の名前（退職・削除は null） */
  callerName: string | null;
  /**
   * 呼んだ人の顔写真（60 秒で切れる署名 URL・ログに出さない）。鳴っている間と応答中だけ。写真が無い・見せない人・署名できないときは null。
   * 引くたびに変わるので、端末は 1 回だけ取る
   */
  callerPhotoUrl: string | null;
  remainingSeconds: number;
  status: "ringing" | "answering" | "missed";
};
/** 着信の鍵の応答。在室の人・ほかの呼び出しは載せない（ロックしたままの端末に渡すため） */
export type AnswerKeyedHuddleRingResult = Pick<JoinMessageHuddleResult, "participantId" | "provider" | "meeting" | "attendee">;

/**
 * 呼んだ側から見た 1 件。鳴らしていない相手（ミュート・知らせない時間帯・別の通話中・参加していない）も、鳴っている相手と
 * 同じ形で返る（理由は返さない）。`answering` = 「出る」を押して入る途中
 */
export type MessageHuddleRingView = {
  id: string;
  userId: string;
  name: string;
  /** 呼んだ人（退職・削除は null） */
  callerId: string | null;
  status: "ringing" | "answering" | "declined" | "missed";
  /** 鳴り終わるまでの秒数（サーバーの時計・終わっていれば 0） */
  remainingSeconds: number;
};

/** 呼び出した結果。`limitedUserIds` = 続けて呼びすぎたので呼ばなかった人 */
export type RingMessageHuddleResult = { rings: MessageHuddleRingView[]; limitedUserIds: string[] };

/** 自分あてに今鳴っている呼び出し。端末は `remainingSeconds` で自分のタイマーを掛ける（`expiresAt` を端末の時計と比べない） */
export type IncomingMessageHuddleRing = {
  id: string;
  huddleId: string;
  channelId: string;
  channelType: ChannelType;
  /** チャンネルの名前。DM は null・グループ DM は自分のほかの人の名前を「、」でつないだ物（一覧に無い事業所のチャンネルからも呼ばれるので、ここで返す） */
  channelName: string | null;
  /** チャンネルを作った人（出たあとに、人を出せるかの判定に使う） */
  channelCreatedBy: string | null;
  /** 呼んだ人（退職・削除は null） */
  caller: { id: string; name: string } | null;
  startedAt: string;
  expiresAt: string;
  remainingSeconds: number;
};

/**
 * 音声の中継（Amazon Chime SDK）の会議。端末の SDK にそのまま渡せる形。
 * 計測の自動送信の宛先（`EventIngestionUrl`）は持たない（端末から送らせない・ホストの実体が落とす）。
 */
export type MessageHuddleMediaMeeting = {
  MeetingId: string;
  MediaRegion: string;
  MediaPlacement: {
    AudioHostUrl: string;
    AudioFallbackUrl: string;
    SignalingUrl: string;
    TurnControlUrl: string;
  };
};

/** 端末ごとの札。⚠️ `JoinToken` は資格情報（入る応答の 1 回だけ。DB・ログ・監査・SSE・Push に載せない） */
export type MessageHuddleMediaAttendee = { AttendeeId: string; ExternalUserId: string; JoinToken: string };

/** 入ったときの応答。`provider` が `fake` のとき（手元）は音声につながらない */
export type JoinMessageHuddleResult = {
  huddle: MessageHuddleView;
  /** 自分のこの端末の参加の行（出るときに渡す） */
  participantId: string;
  provider: "chime" | "fake";
  meeting: MessageHuddleMediaMeeting;
  attendee: MessageHuddleMediaAttendee;
  /** この操作で呼び出した人（DM・グループ DM の通話を始めたときだけ。ほかは空） */
  ring: RingMessageHuddleResult;
};

/** 中継に渡す参加者の名前: 組織の ID と参加の行の ID の hex をつないだ 64 字（中継の上限が 64 字。名前などは渡さない） */
export function huddleExternalUserId(organizationId: string, participantId: string): string {
  return `${organizationId}${participantId}`.replace(/-/g, "").toLowerCase();
}

/** `huddleExternalUserId` の逆。形が違えば null */
export function parseHuddleExternalUserId(value: string): { organizationId: string; participantId: string } | null {
  if (!/^[0-9a-f]{64}$/.test(value)) return null;
  const uuid = (hex: string) => hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
  return { organizationId: uuid(value.slice(0, 32)), participantId: uuid(value.slice(32)) };
}

/** 中継の知らせる参加者（話している人など）→ 参加の行の ID（`MessageHuddleParticipantView.id`） */
export function participantIdOfHuddleExternalUserId(value: string): string | null {
  return parseHuddleExternalUserId(value)?.participantId ?? null;
}

/** 中継（Chime）の参加者の出入りの知らせ（EventBridge の本文のうち使う所だけ）。ほかの種類の知らせは形が合わない */
export const messageHuddleMediaNotificationSchema = z.object({
  source: z.literal("aws.chime"),
  detail: z.object({
    eventType: z.enum(["chime:AttendeeJoined", "chime:AttendeeLeft", "chime:AttendeeDropped"]),
    /** 起きた時刻（ミリ秒） */
    timestamp: z.number().int().positive(),
    meetingId: z.string().min(1).max(64),
    attendeeId: z.string().min(1).max(64),
    externalUserId: z.string(),
  }),
});

export const postAsMemberSchema = z.object({
  channelId: z.string().uuid(),
  /** スレッドの返信なら親（同じチャンネルの本流の投稿） */
  parentId: z.string().uuid().nullable().optional(),
  content: pgText(z.string().trim().min(1).max(MESSAGE_CONTENT_MAX_LENGTH)),
  requestId: z.string().uuid(),
});
export type PostAsMemberInput = z.infer<typeof postAsMemberSchema>;

export const QAITO_WORD = "Peer";
/**
 * 前の呼ぶ言葉（`@qaito`）。当たる言葉として残す（過去の投稿の強調が消えない・打っても答える）。
 * 候補の一覧には出さない（出すのは `QAITO_WORD` だけ）。
 */
export const QAITO_LEGACY_WORDS = ["qaito"] as const;
export const QAITO_RETIRED_WORDS = ["CoCo"] as const;
/** 質問文の上限（`@CoCo`・`@qaito` を除いた本文を切る） */
export const QAITO_QUESTION_MAX_LENGTH = 2000;
/** 文脈（直前の投稿の引用）の上限 */
export const QAITO_CONTEXT_MAX_LENGTH = 8000;
/** 答えの本文の上限 */
export const QAITO_ANSWER_MAX_LENGTH = 1200;
/** 根拠の投稿の上限 */
export const QAITO_SOURCES_MAX = 5;

/**
 * 根拠の投稿（AI の内部の受け渡し・DB の `staff.messages.qaito_sources` の jsonb の形。snake_case）。
 * ID だけ（チャンネル名・本文は載せない ── 読む人が見られるとは限らない）
 */
export type QaitoSourceRef = { message_id: string; channel_id: string; parent_id: string | null };

/** 根拠の投稿（API の応答の形。camelCase） */
export type MessageQaitoSource = { messageId: string; channelId: string; parentId: string | null };

/** 親のループ（基盤 agent の `askQaito`）への入力 */
export type QaitoAskInput = {
  /** `@qaito` を除いた質問（QAITO_QUESTION_MAX_LENGTH まで。空なら message 側が既定の問いを入れる） */
  question: string;
  /** message の core が組み立てた文脈の引用（QAITO_CONTEXT_MAX_LENGTH まで） */
  context: string;
  /** 文脈に入れた投稿（根拠の控えに入る） */
  contextRefs: QaitoSourceRef[];
};

/** 親のループの結果。例外にしない（上限に当たれば partial） */
export type QaitoAskOutcome =
  | {
      ok: true;
      /** QAITO_ANSWER_MAX_LENGTH に切って返す */
      answer: string;
      partial: boolean;
      /** 控え（道具の結果・文脈に実際に出てきた投稿）に絞ったもの。QAITO_SOURCES_MAX まで */
      sources: QaitoSourceRef[];
      /** 呼んだモジュールエージェントの slug（監査用） */
      agents: string[];
      totalMs: number;
    }
  | {
      ok: false;
      code: "forbidden" | "budget" | "monthly_budget" | "guardrail_blocked" | "upstream" | "no_answer" | "internal";
    };

/**
 * 失敗の投稿のコード（文言は `@qaito/vocabulary` の `messageQaito.failure`）。
 * `budget` は Gateway の組織ごとの日次予算、`monthly_budget` は `@qaito` の組織ごとの月の上限、
 * `guardrail_blocked` は答えに Guardrails が BLOCK する情報が含まれていた（ANONYMIZE の置き換えはそのまま答えに出す）。
 * `upstream` は AI の呼び出し（Gateway・Bedrock）が失敗した・応答が途中で切れた（5xx・stream の切断・`message_stop` の無い終わり・
 * SSE の error。親は 1 回だけその場でやり直してから書く）、`no_answer` は呼び出しは返ったが `qaito_finish` に答えが無かった、
 * `internal` はそれ以外（例外・Gateway の宛先が無い）。どれも本文・trace は残さない（コードだけ）
 */
export const qaitoFailureCodeValues = [
  "rate_limited",
  "budget",
  "monthly_budget",
  "forbidden",
  "guardrail_blocked",
  "interrupted",
  "upstream",
  "no_answer",
  "internal",
] as const;
export type QaitoFailureCode = (typeof qaitoFailureCodeValues)[number];

/** 質問の行（`staff.message_qaito_asks`）の状態 */
export const qaitoAskStatusValues = ["pending", "running", "answered", "failed", "abandoned"] as const;
export type QaitoAskStatus = (typeof qaitoAskStatusValues)[number];

/** 職員（名前と ID だけ）。招待・DM の宛先候補、検索の投稿者候補 */
export type MessageUserRef = { userId: string; name: string };

/** 投稿者（退職・削除で投稿の userId が null のとき・Qaito の投稿は null） */
export type MessageAuthor = { id: string; name: string };

/**
 * 発言者の見た目に要る項目（投稿者を持つすべての view に付く）。見た目の判定は
 * `@qaito/modules/message/pure` の `describeAuthor` 1 本（`author === null` を画面ごとに判定しない）
 */
export type MessageAuthorFields = {
  author: MessageAuthor | null;
  authorKind: MessageAuthorKind;
  /** Qaito の投稿で、答えを頼んだ人（誰の権限で調べたか）。退職・Qaito 以外は null */
  askedBy: MessageAuthor | null;
  /** 自動の通知（`authorKind: "system"`）の出どころ。見た目（名前・顔・印）を分ける。system 以外は null（省くと電話受付として描く）。
   * 古い殻が知らない出どころは知っている物に寄せてある（`toWireSystemSource`）。本当の出どころは `systemOrigin` */
  systemSource: MessageSystemSource | null;
  /** 本当の出どころ（寄せる前・DB の値）。新しい殻・Web は `systemSource` より先に見る。前の版の返り・system 以外は null か無し */
  systemOrigin?: MessageSystemSource | null;
  /** 受ける Webhook の投稿の名前（Webhook に付けた名前・消したあとも引ける）。Webhook 以外は null か無し */
  systemLabel?: string | null;
};

/** 投稿そのもの（作成・編集・削除の応答） */
export type MessageRowView = {
  id: string;
  organizationId: string;
  channelId: string;
  userId: string | null;
  parentId: string | null;
  content: string;
  replyCount: number;
  broadcastToChannel: boolean;
  hasAttachment: boolean;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  authorKind: MessageAuthorKind;
  /** 自動の通知の出どころ（system 以外は null・古い殻向けに寄せてある〔toWireSystemSource〕） */
  systemSource: MessageSystemSource | null;
  /** 本当の出どころ（寄せる前・DB の値）。system 以外は null */
  systemOrigin?: MessageSystemSource | null;
  /** 受ける Webhook の投稿の名前（一覧・1 件の口が付ける。Webhook 以外は null か無し） */
  systemLabel?: string | null;
  /** Qaito の投稿が答えた質問の投稿（Qaito 以外は null） */
  questionId: string | null;
  /** Qaito の投稿の根拠（Qaito 以外は null） */
  qaitoSources: MessageQaitoSource[] | null;
  systemMemberId: string | null;
};

/** `users` はリアクションした人（付けた順・全員）。ユーザー行が引けない人は `name: null` */
export type MessageReactionSummary = {
  emoji: string;
  count: number;
  reactedByMe: boolean;
  users: { id: string; name: string | null }[];
};

export type MessageAttachmentSummary = { id: string; fileName: string; mimeType: string; sizeBytes: number };

/** スレッドの親に付く返信の概要。participants は返信した人を新しい順に最大 3 人 */
export type MessageThreadSummary = { lastReplyAt: string | null; participants: { id: string; name: string | null }[] };

/** 「チャンネルにも投稿」した返信に付く親投稿の冒頭。親が削除済みなら excerpt は null */
export type MessageParentPreview = MessageAuthorFields & {
  id: string;
  excerpt: string | null;
  deleted: boolean;
  lastReplyAt: string | null;
};

/** 投稿（一覧・単票・検索）。投稿者・リアクション・添付などを同梱する */
export type MessageView = MessageRowView & {
  author: MessageAuthor | null;
  /** 書いたシステムのメンバーの見え方（名前とアイコン・一覧から引く）。人の投稿は null */
  systemMember: SystemMemberAuthor | null;
  askedBy: MessageAuthor | null;
  reactions: MessageReactionSummary[];
  attachments: MessageAttachmentSummary[];
  thread: MessageThreadSummary | null;
  parentPreview: MessageParentPreview | null;
  linkCards?: MessageLinkCard[];
};

export const MESSAGE_LINK_CARD_KINDS = ["library_page", "drive_folder", "calendar_event", "message", "channel", "screen", "external"] as const;
export type MessageLinkCardKind = (typeof MESSAGE_LINK_CARD_KINDS)[number];

/** 投稿の本文の中の URL 1 つのカード（Slack の unfurl の形: サイト / アプリの名前 → 題 → 説明の 1〜2 行） */
export type MessageLinkCard = {
  /** 本文に書かれた URL（`trimUrl` 後）。画面はこれで本文のリンクと結び付ける */
  url: string;
  kind: MessageLinkCardKind;
  /** アプリの名前（「Qaito ライブラリ」「Qaito Piazza」等） */
  siteName: string;
  title: string;
  /** 1〜2 行の説明（予定の日時・投稿の本文の冒頭等）。無ければ null */
  description: string | null;
  /** 更新日時（ISO 8601）。無ければ null */
  updatedAt: string | null;
  /**
   * 外部のリンク（`kind: "external"`）のとき、最後に実際につないだ先のホスト名（必ず出す・題が偽っていても先が見える）。
   * 内部のリンクは null（省略可・古い版の SDK は欄を知らない）
   */
  host?: string | null;
};

/** ピン留めの一覧の 1 行（投稿の本文・リアクション・添付を同梱） */
export type MessagePinView = MessageAuthorFields & {
  id: string;
  organizationId: string;
  channelId: string;
  messageId: string;
  pinnedBy: string | null;
  pinnedAt: string;
  content: string;
  messageUserId: string | null;
  messageCreatedAt: string;
  messageEditedAt: string | null;
  messageParentId: string | null;
  messageBroadcastToChannel: boolean;
  pinnedByName: string | null;
  reactions: MessageReactionSummary[];
  attachments: MessageAttachmentSummary[];
};

/** アクティビティ（メンション・返信・リアクション・DM）の 1 行 */
export type MessageNotificationView = MessageAuthorFields & {
  id: string;
  organizationId: string;
  userId: string;
  kind: NotificationKind;
  channelId: string;
  messageId: string;
  actorId: string | null;
  emoji: string | null;
  readAt: string | null;
  createdAt: string;
  content: string;
};

/** 自分が関わるスレッドの 1 行 */
export type MessageThreadListItem = MessageAuthorFields & {
  id: string;
  channelId: string;
  userId: string | null;
  content: string;
  replyCount: number;
  createdAt: string;
  lastReplyAt: string | null;
  actualReplyCount: number;
  lastReadAt: string | null;
  hasUnread: boolean;
  /** `includeReplies` のときだけ: 親の投稿（チャンネルの投稿と同じ形・スタンプ・添付・リンクのカードつき） */
  parent?: MessageView;
  /** `includeReplies` のときだけ: 返信の頭（古い順） */
  replies?: MessageView[];
  /** `includeReplies` のときだけ: `replies` に入らなかった返信の数（「ほか N 件の返信を見る」） */
  hiddenReplyCount?: number;
  /** `includeReplies` のときだけ: 親と返信のうちピン留めされている物（チャンネルのピンの一覧と同じ出どころ `staff.message_pins`） */
  pins?: MessageThreadPin[];
};

/** スレッドの画面の投稿のピン留め（だれが留めたか。「○○さんがピン留めしました」） */
export type MessageThreadPin = { messageId: string; pinnedBy: string | null; pinnedByName: string | null };

/** 予約送信 */
export type MessageScheduledView = {
  id: string;
  organizationId: string;
  channelId: string;
  userId: string;
  parentId: string | null;
  content: string;
  scheduledFor: string;
  claimedAt: string | null;
  sentAt: string | null;
  failedReason: string | null;
  createdAt: string;
};

/** リマインダー（作成・完了の応答） */
export type MessageReminderView = {
  id: string;
  organizationId: string;
  userId: string;
  messageId: string | null;
  channelId: string | null;
  note: string | null;
  remindAt: string;
  doneAt: string | null;
  notifiedAt: string | null;
  createdAt: string;
};

/** リマインダーの一覧の 1 行（見えなくなった投稿の本文・投稿者は null） */
export type MessageReminderListItem = MessageReminderView & MessageAuthorFields & {
  messageContent: string | null;
  messageDeletedAt: string | null;
};

/** 添付の行（アップロードの完了の応答） */
export type MessageAttachmentView = {
  id: string;
  organizationId: string;
  messageId: string | null;
  channelId: string;
  uploadedBy: string | null;
  s3Key: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: AttachmentStatus;
  createdAt: string;
};

/** ファイル一覧の 1 行 */
export type MessageAttachmentListItem = MessageAuthorFields & {
  id: string;
  channelId: string;
  messageId: string | null;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  messageCreatedAt: string | null;
};

export type MessageUploadTicket = { attachment_id: string; upload_url: string; expires_in: number };

export type MessageDownloadTicket = {
  url: string;
  expires_at: string;
  file_name: string;
  content_type: string;
  size: number;
  /** この URL の Content-Disposition（画面で開く = inline / ダウンロード = attachment） */
  disposition: "inline" | "attachment";
};

export type MessageTextPreview = {
  text: string;
  /** 先頭だけを返した（元のファイルはもっと大きい） */
  truncated: boolean;
  encoding: "utf-8" | "shift_jis";
  file_name: string;
  content_type: string;
  size: number;
};

export type MessageCustomEmojiView = {
  id: string;
  organizationId: string;
  name: string;
  s3Key: string;
  createdBy: string | null;
  usageCount: number;
  createdAt: string;
};

export type MessageCustomEmojiListItem = MessageCustomEmojiView & { imageUrl: string | null };

export type MessageEmojiTicket = { emoji: MessageCustomEmojiView; upload_url: string; expires_in: number };

/**
 * 未読のまとめ（GET /message/unread-summary）。モバイルのアプリのバッジと、Web の見出しの件数に使う。
 * どれも `MESSAGE_UNREAD_COUNT_CAP` で数え止める（その値は「99 件を超えている」の意味）。
 */
/**
 * GET /message/facilities の 1 行（Piazza の事業所の列）。並びは本人が保存した並び（PUT /message/facilities/order）が先で、残りは名前順。自分の事業所の範囲の事業所（ルートは有効な事業所すべて・ほかは所属している有効な事業所。管理者も同じ）。
 * 未読はその事業所に置いたチャンネルだけ（組織共通と DM は含めない）。数え方は一覧の未読と同じ（通知しないにしたチャンネルは数えない・
 * `MESSAGE_UNREAD_COUNT_CAP` で止める）
 */
export type MessageFacility = {
  id: string;
  name: string;
  unreadCount: number;
  hasUnread: boolean;
  colorIndex: number;
  serviceTypeCode: string | null;
};

/** GET /message/channels/:id/place-preview の答え（読むだけ） */
export type MessageChannelPlacePreview = {
  to: { facilityId: string | null; facilityName: string | null };
  /** 移すと見えなくなる人の数（今の参加者〔0738 の導出を含む・外された人は除く〕のうち、移したあと見られない在籍者） */
  hiddenMembers: number;
  /** 移す先に同じ名前のチャンネルがある（このままでは移せない） */
  nameTaken: boolean;
};

export type MessageUnreadSummary = {
  /** 未読のアクティビティ（自分あてのメンション・返信・リアクション・DM の通知）。バッジはこの数 */
  activity: number;
  /** 未読の投稿がある、参加中の DM・グループ DM の数 */
  directChannels: number;
  /** 未読の投稿がある、参加中のチャンネルの数（DM を除く・アーカイブ済みを除く） */
  channels: number;
};

export type MessageUserPrefsView = {
  showMention: boolean;
  showReply: boolean;
  showReaction: boolean;
  showBroadcast: boolean;
  statusEmoji: string | null;
  statusText: string | null;
  pushEnabled: boolean;
  /** push を止める時間帯（JST の "HH:MM"）。無ければ両方 null */
  quietStart: string | null;
  quietEnd: string | null;
};

export type MessagePermissionContext = {
  userId: string;
  /** 組織の管理者（管理コンソールに入れる人）。常に Piazza の管理者（`role` は admin） */
  isAdmin: boolean;
  role: MessageRole;
  canWrite: boolean;
  /** スマホの着信が動いているか（止めている間と、尋ねた端末の種類に着信の Push を送れない環境では false）。端末は true のときだけ着信の許可を尋ねる */
  phoneRings: boolean;
};

/**
 * Piazza の中だけで効く役。**scope・DB の門番・トークン・権限セットには載せない**（細かい権限の材料）。
 * 組織の管理者（console 柱・ルート）は常に admin。割り当てが無ければ member
 */
export const messageRoleValues = ["admin", "moderator", "member"] as const;
export type MessageRole = (typeof messageRoleValues)[number];

/** 割り当てられる役（member は「割り当てが無い」ことで表す） */
export const assignableMessageRoleValues = ["admin", "moderator"] as const;
export type AssignableMessageRole = (typeof assignableMessageRoleValues)[number];

/** 役の強さ（人とグループの両方から付いたら強い方） */
export const MESSAGE_ROLE_RANK: Readonly<Record<MessageRole, number>> = { member: 0, moderator: 1, admin: 2 };

/**
 * POST /message/roles — 人かグループのどちらか一方に役を付ける（同じ相手に別の役があれば付け替え）
 */
export const assignMessageRoleSchema = z.union([
  z.object({ role: z.enum(assignableMessageRoleValues), userId: uuidField }).strict(),
  z.object({ role: z.enum(assignableMessageRoleValues), groupId: uuidField }).strict(),
]);
export type AssignMessageRoleInput = z.infer<typeof assignMessageRoleSchema>;

/** 役の割り当て 1 行（相手は人かグループ） */
export type MessageRoleAssignmentView = {
  id: string;
  role: AssignableMessageRole;
  subjectKind: "user" | "group";
  /** 人なら userId、グループなら groupId */
  subjectId: string;
  /** 相手の名前（引けなければ null） */
  name: string | null;
  /** 人が退職（アーカイブ）している。グループは常に false */
  archived: boolean;
  /** グループの人数（人なら null） */
  memberCount: number | null;
  /** グループの在籍のメンバー（人なら null）。保存後に管理できる人を、重なりを除いて数えるのに使う */
  memberIds: string[] | null;
  createdAt: string;
};

/** 常に管理者の人（組織の管理者。外せない） */
export type MessageRoleOrgAdmin = { userId: string; name: string };

/** 追加の候補（組織の在籍の職員とグループ） */
export type MessageRoleCandidates = {
  users: { userId: string; name: string }[];
  /** memberIds は在籍のメンバー（保存後に管理できる人を重なりを除いて数えるのに使う） */
  groups: { groupId: string; name: string; memberCount: number; memberIds: string[] }[];
};

/** GET /message/roles の応答（役の画面がこれ 1 本で描ける） */
export type MessageRolesView = {
  assignments: MessageRoleAssignmentView[];
  orgAdmins: MessageRoleOrgAdmin[];
  candidates: MessageRoleCandidates;
  /** 呼んだ本人（自分の役が変わる警告の計算に使う） */
  me: { userId: string; isOrgAdmin: boolean; groupIds: string[] };
};

/** `since` の既定と下限（これより古いものは返さない。ずっと開いていなかったブラウザに古い通知を並べない） */
export const PUSH_PREVIEWS_LOOKBACK_MS = 10 * 60 * 1000;
/** 1 回に返す通知の数。残りは `more` の件数だけ（1 件の「ほか n 件」にまとめる） */
export const PUSH_PREVIEWS_MAX = 5;

/**
 * `GET /message/push-previews` の問い。`sub` はこのブラウザの購読の行の ID（在れば持ち主とセッションの人を照合する）。
 * 無ければ照合せず、セッションの本人の未読を返すだけ（デスクトップの殻の中のページが使う・service worker の道は BFF が sub を必須にする）
 */
export const pushPreviewsQuerySchema = z.object({
  sub: z.string().uuid().optional(),
  since: z.string().datetime({ offset: true }).optional(),
});

/** 通知 1 件。文はスマホの通知の拡張と同じ組み立て（`composePushPreview`）。押した先は ID から service worker が組む */
export type MessagePushPreviewItem = {
  messageId: string;
  channelId: string;
  /** スレッドの返信なら親の投稿 */
  parentId: string | null;
  title: string;
  /** `# チャンネル名`。DM は null */
  subtitle: string | null;
  body: string;
};

/** `mismatch` = 購読の行の持ち主がセッションの人でない（行は失効させた。ブラウザは購読を解除して通知を閉じる） */
export type MessagePushPreviews = { items: MessagePushPreviewItem[]; more: number; mismatch: boolean };
