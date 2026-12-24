
import type {
  AssignMessageRoleInput,
  BulkUpdateMessageChannelsInput,
  CancelMessageHuddleRingInput,
  CreateMessageAttachmentUploadInput,
  CreateMessageChannelInput,
  CreateMessageCustomEmojiInput,
  CreateMessageCustomEmojiResult,
  CreateMessageDmInput,
  CreateMessageFacilityChannelInput,
  CreateMessageInput,
  CreateMessageReminderInput,
  CreateMessageScheduledInput,
  CreateMessageWebhookInput,
  DeclineMessageHuddleRingInput,
  IncomingMessageHuddleRing,
  JoinMessageHuddleInput,
  JoinMessageHuddleResult,
  LeaveMessageHuddleInput,
  ListMessageAttachmentsQuery,
  ListMessageChannelsQuery,
  ListMessageHuddleRingsQuery,
  ListMessageRemindersQuery,
  ListMessageThreadsQuery,
  ListMessagesQuery,
  MarkMessageThreadsReadInput,
  MessageActiveDays,
  MessageAttachment,
  MessageAttachmentDownloadQuery,
  MessageAttachmentDownloadUrl,
  MessageAttachmentListItem,
  MessageAttachmentText,
  MessageAttachmentUploadTicket,
  MessageAuthorListItem,
  MessageBulkChannelResult,
  MessageChannel,
  MessageChannelFavoriteResult,
  MessageChannelMember,
  MessageChannelNicknameResult,
  MessageChannelNotifyLevelResult,
  MessageChannelPlacePreview,
  MessageChannelSystemMember,
  MessageCustomEmoji,
  MessageCustomEmojiListItem,
  MessageDirectoryQuery,
  MessageDirectoryUser,
  MessageFacility,
  MessageFacilityFilterQuery,
  MessageHuddle,
  MessageInvitableSystemMember,
  MessageMentionTarget,
  MessageMessage,
  MessageMessageRow,
  MessageMutedUser,
  MessageNotification,
  MessagePermissionContext,
  MessagePermissionContextQuery,
  MessagePersonPhoto,
  MessagePhotoTicket,
  MessagePin,
  MessagePushPreviews,
  MessagePushPreviewsQuery,
  MessageReminder,
  MessageReminderListItem,
  MessageRoleAssignment,
  MessageRolesView,
  MessageScheduledMessage,
  MessageThreadFollow,
  MessageThreadListItem,
  MessageTypingInput,
  MessageUnreadSummary,
  MessageUserPrefs,
  MessageWebhook,
  MessageWebhookWithUrl,
  MoveMessageChannelPlaceInput,
  RingMessageHuddleInput,
  RingMessageHuddleResult,
  SearchMessagesQuery,
  SetMessageChannelFavoriteInput,
  SetMessageChannelNicknameInput,
  SetMessageChannelNotifyLevelInput,
  SetMessageFacilityOrderInput,
  UpdateMessageChannelInput,
  UpdateMessageInput,
  UpdateMessageUserPrefsInput,
  UpdateMessageWebhookInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createMessageNamespace(tx: SdkTransport) {
  return {
    /** チャンネル（公開 / 非公開 / DM / グループ DM / 施設） */
    channels: {
      /** 可視集合 V + 未読件数・参加状態 GET /message/channels */
      list: (params?: ListMessageChannelsQuery) =>
        tx.request<MessageChannel[]>("GET", `/message/channels${buildQueryString(params)}`),
      /** 1 件（一覧の 1 行と同じ形。見えないチャンネルは 404）GET /message/channels/:id */
      get: (id: string) => tx.request<MessageChannel>("GET", `/message/channels/${pathParam(id, "id")}`),
      /** 作成（公開 / 非公開・facilityId で事業所に置く。非公開は Piazza の管理者だけ）POST /message/channels */
      create: (input: CreateMessageChannelInput) =>
        tx.request<MessageChannel>("POST", "/message/channels", input),
      /** 置き場を移すとどうなるか（to = "org" か事業所の id・読むだけ）GET /message/channels/:id/place-preview */
      placePreview: (id: string, to: string) =>
        tx.request<MessageChannelPlacePreview>("GET", `/message/channels/${pathParam(id, "id")}/place-preview${buildQueryString({ to })}`),
      /** 置き場（組織共通 / 事業所）を移す（作成者かモデレーター以上・普通のチャンネルだけ）PATCH /message/channels/:id/place */
      place: (id: string, input: MoveMessageChannelPlaceInput) =>
        tx.request<MessageChannel>("PATCH", `/message/channels/${pathParam(id, "id")}/place`, input),
      /** DM / グループ DM の get-or-create（facilityId でその事業所の DM。省くと今ある組織共通の DM だけ・無ければ 403 FACILITY_REQUIRED）POST /message/channels/dm */
      createDm: (input: CreateMessageDmInput) =>
        tx.request<MessageChannel>("POST", "/message/channels/dm", input),
      /** 事業所の既定のチャンネル（事業所連絡・マイジョブ報告）の get-or-create（その事業所が自分の事業所の範囲に入る人）POST /message/channels/facility */
      createFacility: (input: CreateMessageFacilityChannelInput) =>
        tx.request<MessageChannel>("POST", "/message/channels/facility", input),
      /** 更新（作成者 or console 柱アクセス。公開と非公開の切り替えは Piazza の管理者だけ）PATCH /message/channels/:id */
      update: (id: string, input: UpdateMessageChannelInput) =>
        tx.request<MessageChannel>("PATCH", `/message/channels/${pathParam(id, "id")}`, input),
      /** アーカイブ PATCH /message/channels/:id/archive */
      archive: (id: string) =>
        tx.request<MessageChannel>("PATCH", `/message/channels/${pathParam(id, "id")}/archive`, {}),
      /** アーカイブの解除（作成者 or console 柱アクセス）PATCH /message/channels/:id/unarchive */
      unarchive: (id: string) =>
        tx.request<MessageChannel>("PATCH", `/message/channels/${pathParam(id, "id")}/unarchive`, {}),
      /** 削除（`message:delete` + console 柱アクセス）DELETE /message/channels/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/message/channels/${pathParam(id, "id")}`),
      members: {
        /** 参加者（Piazza の管理者と、DM・グループ DM の参加者だけ）GET /message/channels/:channelId/members */
        list: (channelId: string) =>
          tx.request<MessageChannelMember[]>("GET", `/message/channels/${pathParam(channelId, "channelId")}/members`),
        /** 参加する（userId を省く・自分。公開だけ）・人を足す（ほかの人は Piazza の管理者だけ。管理者に外された人は自分では入り直せない。DM・事業所の全員のチャンネルは不可）POST /message/channels/:channelId/members */
        add: (channelId: string, userId?: string) =>
          tx.request<null>("POST", `/message/channels/${pathParam(channelId, "channelId")}/members`, userId ? { userId } : {}),
        /** 抜ける（userId が自分・公開だけ・入り直せる）・人を外す（ほかの人は Piazza の管理者だけ。DM・事業所の全員のチャンネル・全体連絡は不可。公開から外した人も、開けば読み書きできる）DELETE /message/channels/:channelId/members/:userId */
        remove: (channelId: string, userId: string) =>
          tx.request<null>("DELETE", `/message/channels/${pathParam(channelId, "channelId")}/members/${pathParam(userId, "userId")}`),
      },
      systemMembers: {
        /** チャンネルに参加しているシステムのメンバー（@ の候補・一覧の「システム」の段）GET /message/channels/:channelId/system-members */
        list: (channelId: string) =>
          tx.request<MessageChannelSystemMember[]>("GET", `/message/channels/${pathParam(channelId, "channelId")}/system-members`),
        /** システムのメンバーを招待（Piazza の管理者だけ。既定のチャンネル・DM・事業所チャンネルは不可）POST /message/channels/:channelId/system-members */
        add: (channelId: string, systemMemberId: string) =>
          tx.request<null>("POST", `/message/channels/${pathParam(channelId, "channelId")}/system-members`, { systemMemberId }),
        /** システムのメンバーを外す（Piazza の管理者だけ）DELETE /message/channels/:channelId/system-members/:systemMemberId */
        remove: (channelId: string, systemMemberId: string) =>
          tx.request<null>("DELETE", `/message/channels/${pathParam(channelId, "channelId")}/system-members/${pathParam(systemMemberId, "systemMemberId")}`),
      },
      webhooks: {
        /** チャンネルの受ける Webhook の一覧（URL は載らない）GET /message/channels/:id/webhooks */
        list: (id: string) =>
          tx.request<MessageWebhook[]>("GET", `/message/channels/${pathParam(id, "id")}/webhooks`),
        /** 受ける Webhook を作る（チャンネルの作成者かモデレーター以上・既定のチャンネルは Piazza の管理者だけ）。`url` はこの応答でだけ返る POST /message/channels/:id/webhooks */
        create: (id: string, data: CreateMessageWebhookInput) =>
          tx.request<MessageWebhookWithUrl>("POST", `/message/channels/${pathParam(id, "id")}/webhooks`, data),
      },
      huddle: {
        /** 進行中のハドル（音声通話）と今いる人。通話していなければ null GET /message/channels/:id/huddle */
        get: (id: string) =>
          tx.request<MessageHuddle | null>("GET", `/message/channels/${pathParam(id, "id")}/huddle`),
        /** ハドルを始める・入る（チャンネルに参加している人だけ）。`attendee.JoinToken` は資格情報（この応答でだけ返る・保存やログに残さない）POST /message/channels/:id/huddle/join */
        join: (id: string, data: JoinMessageHuddleInput) =>
          tx.request<JoinMessageHuddleResult>("POST", `/message/channels/${pathParam(id, "id")}/huddle/join`, data),
        /** 自分のこの端末が出る（もう出ていても成功）POST /message/channels/:id/huddle/leave */
        leave: (id: string, data: LeaveMessageHuddleInput) =>
          tx.request<null>("POST", `/message/channels/${pathParam(id, "id")}/huddle/leave`, data),
        /** 全員を出して終える（始めた人・チャンネルの作成者か、モデレーター以上）POST /message/channels/:id/huddle/end */
        end: (id: string) => tx.request<null>("POST", `/message/channels/${pathParam(id, "id")}/huddle/end`),
        /** ほかの人をハドルから出す（その人の端末を全部）POST /message/channels/:id/huddle/members/:userId/remove */
        removeMember: (id: string, userId: string) =>
          tx.request<null>("POST", `/message/channels/${pathParam(id, "id")}/huddle/members/${pathParam(userId, "userId")}/remove`),
        /** 選んだ人を通話に呼び出す（今その通話に居て、投稿できる人だけ）POST /message/channels/:id/huddle/ring */
        ring: (id: string, data: RingMessageHuddleInput) =>
          tx.request<RingMessageHuddleResult>("POST", `/message/channels/${pathParam(id, "id")}/huddle/ring`, data),
        /** 呼び出しを取り消す（userIds を省くと、鳴っている全員）POST /message/channels/:id/huddle/ring/cancel */
        cancelRing: (id: string, data: CancelMessageHuddleRingInput) =>
          tx.request<null>("POST", `/message/channels/${pathParam(id, "id")}/huddle/ring/cancel`, data),
        /** 自分あての呼び出しに出ない（もう終わっていても成功）POST /message/channels/:id/huddle/ring/decline */
        declineRing: (id: string, data: DeclineMessageHuddleRingInput) =>
          tx.request<null>("POST", `/message/channels/${pathParam(id, "id")}/huddle/ring/decline`, data),
      },
      /** このチャンネルの自分の通知の段（all / direct / none）PUT /message/channels/:id/notify-level */
      setNotifyLevel: (id: string, input: SetMessageChannelNotifyLevelInput) =>
        tx.request<MessageChannelNotifyLevelResult>("PUT", `/message/channels/${pathParam(id, "id")}/notify-level`, input),
      /** 全チャンネルの設定を一括で変える（Piazza の管理者だけ）POST /message/channels/bulk */
      bulkUpdate: (input: BulkUpdateMessageChannelsInput) =>
        tx.request<MessageBulkChannelResult>("POST", "/message/channels/bulk", input),
      /** グループ DM に自分だけの呼び名を付ける・外す（nickname: null）PUT /message/channels/:id/nickname */
      setNickname: (id: string, input: SetMessageChannelNicknameInput) =>
        tx.request<MessageChannelNicknameResult>("PUT", `/message/channels/${pathParam(id, "id")}/nickname`, input),
      /** チャンネルを自分のお気に入りにする・外す（favorite: false）。付けるのは参加しているチャンネルだけ（公開に入っていないと 403 NOT_JOINED）PUT /message/channels/:id/favorite */
      setFavorite: (id: string, input: SetMessageChannelFavoriteInput) =>
        tx.request<MessageChannelFavoriteResult>("PUT", `/message/channels/${pathParam(id, "id")}/favorite`, input),
    },
    /** 事業所の列（自分の事業所の範囲の事業所） */
    facilities: {
      /** 事業所の列（自分の事業所の範囲の事業所と、その事業所のチャンネルの未読。本人の並び → 名前順）GET /message/facilities */
      list: () => tx.request<MessageFacility[]>("GET", "/message/facilities"),
      /** 事業所の列の本人の並びを保存する（範囲外・重複は捨てる・空は名前順に戻す）PUT /message/facilities/order */
      setOrder: (input: SetMessageFacilityOrderInput) =>
        tx.request<MessageFacility[]>("PUT", "/message/facilities/order", input),
    },
    huddleRings: {
      /** 自分あてに今鳴っている通話の呼び出し GET /message/huddle-rings */
      list: (params?: ListMessageHuddleRingsQuery) =>
        tx.request<IncomingMessageHuddleRing[]>("GET", `/message/huddle-rings${buildQueryString(params)}`),
    },
    webhooks: {
      /** 名前を変える・止める・再開する PATCH /message/webhooks/:id */
      update: (id: string, data: UpdateMessageWebhookInput) =>
        tx.request<MessageWebhook>("PATCH", `/message/webhooks/${pathParam(id, "id")}`, data),
      /** URL を作り直す（前の URL はその場で無効）。`url` はこの応答でだけ返る POST /message/webhooks/:id/regenerate */
      regenerate: (id: string) =>
        tx.request<MessageWebhookWithUrl>("POST", `/message/webhooks/${pathParam(id, "id")}/regenerate`),
      /** 消す（URL はその場で無効・過去の投稿は残る）DELETE /message/webhooks/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/message/webhooks/${pathParam(id, "id")}`),
    },
    systemMembers: {
      /** 招待できるシステムのメンバー GET /message/system-members */
      list: () => tx.request<MessageInvitableSystemMember[]>("GET", `/message/system-members`),
    },
    /** 投稿（スレッドは parentId） */
    messages: {
      /** 投稿一覧（parentId でスレッド）GET /message/channels/:channelId/messages */
      list: (channelId: string, params?: ListMessagesQuery) =>
        tx.request<MessageMessage[]>("GET", `/message/channels/${pathParam(channelId, "channelId")}/messages${buildQueryString(params)}`),
      /** 1 件 GET /message/messages/:id */
      get: (id: string) => tx.request<MessageMessage>("GET", `/message/messages/${pathParam(id, "id")}`),
      /** 投稿 POST /message/channels/:channelId/messages */
      create: (channelId: string, input: CreateMessageInput) =>
        tx.request<MessageMessageRow>("POST", `/message/channels/${pathParam(channelId, "channelId")}/messages`, input),
      /** 編集（本人のみ）PATCH /message/messages/:id */
      update: (id: string, input: UpdateMessageInput) =>
        tx.request<MessageMessageRow>("PATCH", `/message/messages/${pathParam(id, "id")}`, input),
      /** 論理削除（本人は `message:write`・他人の投稿は `message:delete` + console 柱アクセス）DELETE /message/messages/:id */
      delete: (id: string) =>
        tx.request<MessageMessageRow>("DELETE", `/message/messages/${pathParam(id, "id")}`),
      /** 既読カーソル更新（at 省略で現在時刻。今より先の時刻は今で止める）POST /message/channels/:channelId/read */
      markRead: (channelId: string, at?: string) =>
        tx.request<null>("POST", `/message/channels/${pathParam(channelId, "channelId")}/read`, at ? { at } : {}),
      /** スレッド既読 POST /message/messages/:id/thread-read */
      markThreadRead: (id: string) =>
        tx.request<null>("POST", `/message/messages/${pathParam(id, "id")}/thread-read`, {}),
      /** 「入力中」の合図（3 秒に 1 回まで・DB に書かない。parentId でスレッド・stopped で取り下げ）POST /message/channels/:channelId/typing */
      typing: (channelId: string, input?: MessageTypingInput) =>
        tx.request<null>("POST", `/message/channels/${pathParam(channelId, "channelId")}/typing`, input ?? {}),
      /** ここから未読にする（既読の位置を投稿の直前へ戻す）POST /message/messages/:id/unread */
      markUnread: (id: string) =>
        tx.request<null>("POST", `/message/messages/${pathParam(id, "id")}/unread`, {}),
      /** 検索（空白区切りの語のどれかを含む投稿・当たった語の多い順。可視集合 V の中だけ）GET /message/search */
      search: (params: SearchMessagesQuery) =>
        tx.request<MessageMessage[]>("GET", `/message/search${buildQueryString(params)}`),
    },
    /** リアクション */
    reactions: {
      /** リアクション POST /message/messages/:id/reactions */
      add: (messageId: string, emoji: string) =>
        tx.request<null>("POST", `/message/messages/${pathParam(messageId, "messageId")}/reactions`, { emoji }),
      /** リアクション解除 DELETE /message/messages/:id/reactions/:emoji */
      remove: (messageId: string, emoji: string) =>
        tx.request<null>("DELETE", `/message/messages/${pathParam(messageId, "messageId")}/reactions/${pathParam(emoji, "emoji")}`),
    },
    /** 添付（presigned PUT → complete → 投稿に紐付け） */
    attachments: {
      /** 可視チャンネルで共有された添付の一覧 GET /message/attachments */
      list: (params?: ListMessageAttachmentsQuery) =>
        tx.request<MessageAttachmentListItem[]>("GET", `/message/attachments${buildQueryString(params)}`),
      /** presigned PUT の発行（pending 行を先に作る）POST /message/channels/:channelId/attachments */
      requestUpload: (channelId: string, input: CreateMessageAttachmentUploadInput) =>
        tx.request<MessageAttachmentUploadTicket>("POST", `/message/channels/${pathParam(channelId, "channelId")}/attachments`, input),
      /** アップロード完了（実体・サイズ・magic bytes を検証して ready へ）POST /message/attachments/:id/complete */
      complete: (id: string) =>
        tx.request<MessageAttachment>("POST", `/message/attachments/${pathParam(id, "id")}/complete`, {}),
      /** presigned GET（有効 300 秒。可視集合 V 経由でのみ発行）。disposition=inline で画面内表示用（画像・PDF・動画・音声だけ）GET /message/attachments/:id/url */
      getUrl: (id: string, params?: MessageAttachmentDownloadQuery) =>
        tx.request<MessageAttachmentDownloadUrl>("GET", `/message/attachments/${pathParam(id, "id")}/url${buildQueryString(params)}`),
      /** テキスト・CSV の中身を文字として返す（先頭 256KB まで）GET /message/attachments/:id/text */
      getText: (id: string) =>
        tx.request<MessageAttachmentText>("GET", `/message/attachments/${pathParam(id, "id")}/text`),
    },
    /** 投稿者（検索の絞り込み候補） */
    authors: {
      /** 検索の投稿者絞り込み候補 GET /message/authors */
      list: () => tx.request<MessageAuthorListItem[]>("GET", "/message/authors"),
    },
    /** 職員ディレクトリ（招待・DM の宛先候補） */
    directory: {
      /** 招待・DM の宛先候補（同じ組織の在籍中の職員。facilityId を渡すと、その事業所の範囲の人だけ。channelId を渡すと、そのチャンネルで名指しのメンションになる人だけ）GET /message/directory */
      list: (params?: MessageDirectoryQuery) =>
        tx.request<MessageDirectoryUser[]>("GET", `/message/directory${buildQueryString(params)}`),
    },
    /** 同じ組織の人の顔写真（版の一覧と 1 枚の署名 URL） */
    people: {
      /** 写真のある人の写真の版（アーカイブ・ルートアカウントは出ない）GET /message/people/photos */
      photos: () => tx.request<MessagePersonPhoto[]>("GET", "/message/people/photos"),
      /** 1 人の顔写真の署名 URL（60 秒）GET /message/people/:userId/photo */
      photoUrl: (userId: string) =>
        tx.request<MessagePhotoTicket>("GET", `/message/people/${pathParam(userId, "userId")}/photo`),
    },
    /** スレッドのフォロー（親の投稿の ID。親の投稿者・返信した人は自動でフォロー扱い） */
    threadFollows: {
      /** スレッドを自分がフォローしているか GET /message/messages/:id/follow */
      get: (id: string) =>
        tx.request<MessageThreadFollow>("GET", `/message/messages/${pathParam(id, "id")}/follow`),
      /** スレッドをフォローする・やめる PUT /message/messages/:id/follow */
      set: (id: string, following: boolean) =>
        tx.request<MessageThreadFollow>("PUT", `/message/messages/${pathParam(id, "id")}/follow`, { following }),
    },
    /** 人のミュート（その人が起こした通知を自分には出さない） */
    mutes: {
      /** 自分がミュートしている人 GET /message/mutes */
      list: () => tx.request<MessageMutedUser[]>("GET", "/message/mutes"),
      /** ある人をミュートする（冪等）PUT /message/mutes/:userId */
      add: (userId: string) =>
        tx.request<{ userId: string }>("PUT", `/message/mutes/${pathParam(userId, "userId")}`, {}),
      /** ミュートを外す（冪等）DELETE /message/mutes/:userId */
      remove: (userId: string) =>
        tx.request<{ userId: string }>("DELETE", `/message/mutes/${pathParam(userId, "userId")}`),
    },
    /** その月に投稿のある日（日付へ移動のカレンダー） */
    activeDays: {
      /** その月に投稿のある日（JST）GET /message/channels/:channelId/active-days?month=YYYY-MM */
      list: (channelId: string, month: string) =>
        tx.request<MessageActiveDays>("GET", `/message/channels/${pathParam(channelId, "channelId")}/active-days${buildQueryString({ month })}`),
    },
    /** メンションの宛先（@ で所属の全員に知らせるグループ・事業所） */
    mentionTargets: {
      /** @ の候補にできるユーザーグループと事業所 GET /message/mention-targets */
      list: () => tx.request<MessageMentionTarget[]>("GET", "/message/mention-targets"),
    },
    /** 自分が関わるスレッド */
    threads: {
      /** 自分が関わるスレッド（未読フラグ付き・includeReplies で親と返信の頭を同梱）GET /message/threads */
      list: (params?: ListMessageThreadsQuery) =>
        tx.request<MessageThreadListItem[]>("GET", `/message/threads${buildQueryString(params)}`),
      /** 自分のスレッドの既読をまとめて進める（20 本まで・見えない ID は黙って飛ばす）POST /message/threads/read */
      markRead: (input: MarkMessageThreadsReadInput) =>
        tx.request<{ read: number }>("POST", "/message/threads/read", input),
    },
    /** アクティビティ（メンション・返信・リアクション・DM） */
    activity: {
      /** アクティビティ GET /message/activity */
      list: (params?: MessageFacilityFilterQuery) =>
        tx.request<MessageNotification[]>("GET", `/message/activity${buildQueryString(params)}`),
      /** 既読 PATCH /message/activity/:id/read */
      markRead: (id: string) =>
        tx.request<null>("PATCH", `/message/activity/${pathParam(id, "id")}/read`, {}),
      /** 全件既読（facilityId を渡すと、その事業所 + 組織共通 + DM の通知だけ）PATCH /message/activity/read-all */
      markAllRead: (params?: MessageFacilityFilterQuery) =>
        tx.request<null>("PATCH", `/message/activity/read-all${buildQueryString(params)}`, {}),
      /** 未読のまとめ（未読のアクティビティ・未読のある DM とチャンネルの数）GET /message/unread-summary */
      unreadSummary: (params?: MessageFacilityFilterQuery) =>
        tx.request<MessageUnreadSummary>("GET", `/message/unread-summary${buildQueryString(params)}`),
    },
    /** Web Push・デスクトップの殻の通知の文（Piazza の service worker・殻の中のページが BFF 越しに読む・既読にしない） */
    pushPreviews: {
      /** Web Push・デスクトップの殻の通知の文（sub が在れば持ち主を照合し、違えば mismatch・sub なしは本人の未読だけ・読むだけ）GET /message/push-previews */
      list: (params: MessagePushPreviewsQuery) =>
        tx.request<MessagePushPreviews>("GET", `/message/push-previews${buildQueryString(params)}`),
    },
    /** ピン留め */
    pins: {
      /** ピン留め一覧 GET /message/channels/:channelId/pins */
      list: (channelId: string) =>
        tx.request<MessagePin[]>("GET", `/message/channels/${pathParam(channelId, "channelId")}/pins`),
      /** ピン留め POST /message/messages/:id/pin */
      add: (messageId: string) =>
        tx.request<null>("POST", `/message/messages/${pathParam(messageId, "messageId")}/pin`, {}),
      /** ピン解除 DELETE /message/messages/:id/pin */
      remove: (messageId: string) =>
        tx.request<null>("DELETE", `/message/messages/${pathParam(messageId, "messageId")}/pin`),
    },
    /** 予約送信 */
    scheduled: {
      /** 自分の未送信予約（facilityId で選んだ事業所の面に絞る）GET /message/scheduled */
      list: (params?: MessageFacilityFilterQuery) =>
        tx.request<MessageScheduledMessage[]>("GET", `/message/scheduled${buildQueryString(params)}`),
      /** 予約送信 POST /message/channels/:channelId/scheduled */
      create: (channelId: string, input: CreateMessageScheduledInput) =>
        tx.request<MessageScheduledMessage>("POST", `/message/channels/${pathParam(channelId, "channelId")}/scheduled`, input),
      /** 取消（本人のみ・送信済みは不可）DELETE /message/scheduled/:id */
      cancel: (id: string) => tx.request<null>("DELETE", `/message/scheduled/${pathParam(id, "id")}`),
    },
    /** リマインダー */
    reminders: {
      /** リマインダー（既定は未完了のみ・status=open|done|all）GET /message/reminders */
      list: (params?: ListMessageRemindersQuery) =>
        tx.request<MessageReminderListItem[]>("GET", `/message/reminders${buildQueryString(params)}`),
      /** 作成（messageId か note のいずれか必須）POST /message/reminders */
      create: (input: CreateMessageReminderInput) =>
        tx.request<MessageReminder>("POST", "/message/reminders", input),
      /** 完了 PATCH /message/reminders/:id/done */
      done: (id: string) =>
        tx.request<MessageReminder>("PATCH", `/message/reminders/${pathParam(id, "id")}/done`, {}),
      /** 削除（本人のみ）DELETE /message/reminders/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/message/reminders/${pathParam(id, "id")}`),
    },
    /** カスタム絵文字 */
    emoji: {
      /** カスタム絵文字（画像の署名つき URL つき）GET /message/emoji */
      list: () => tx.request<MessageCustomEmojiListItem[]>("GET", "/message/emoji"),
      /** 登録（upload_url へ PUT したのち complete）POST /message/emoji */
      create: (input: CreateMessageCustomEmojiInput) =>
        tx.request<CreateMessageCustomEmojiResult>("POST", "/message/emoji", input),
      /** アップロード完了確認 POST /message/emoji/:id/complete */
      complete: (id: string) =>
        tx.request<MessageCustomEmoji>("POST", `/message/emoji/${pathParam(id, "id")}/complete`, {}),
      /** 削除（`message:delete` + console 柱アクセス）DELETE /message/emoji/:id */
      delete: (id: string) => tx.request<null>("DELETE", `/message/emoji/${pathParam(id, "id")}`),
    },
    /** 個人設定（アクティビティの出し分け） */
    prefs: {
      /** 自分の設定（アクティビティの出し分け・ステータス・push と止める時間帯）GET /message/prefs */
      get: () => tx.request<MessageUserPrefs>("GET", "/message/prefs"),
      /** 自分の設定の更新 PATCH /message/prefs */
      update: (input: UpdateMessageUserPrefsInput) =>
        tx.request<MessageUserPrefs>("PATCH", "/message/prefs", input),
    },
    /** 権限の材料（画面の出し分け用。規則は @qaito/modules/message/permissions） */
    permissions: {
      /** 画面の出し分けに使う権限の材料（自分のこと）GET /message/permission-context */
      context: (params?: MessagePermissionContextQuery) =>
        tx.request<MessagePermissionContext>("GET", `/message/permission-context${buildQueryString(params)}`),
    },
    /** Piazza の役（管理者・モデレーター）の割り当て。Piazza の管理者だけが使える */
    roles: {
      /** Piazza の役の一覧（割り当て・常に管理者の人・追加の候補。Piazza の管理者だけ）GET /message/roles */
      list: () => tx.request<MessageRolesView>("GET", "/message/roles"),
      /** 人かグループに役を付ける（同じ相手は付け替え。Piazza の管理者だけ）POST /message/roles */
      assign: (input: AssignMessageRoleInput) =>
        tx.request<MessageRoleAssignment>("POST", "/message/roles", input),
      /** 役の割り当てを外す（Piazza の管理者だけ）DELETE /message/roles/:id */
      unassign: (id: string) => tx.request<{ id: string }>("DELETE", `/message/roles/${pathParam(id, "id")}`),
    },
  };
}
