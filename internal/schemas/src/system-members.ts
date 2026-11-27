
/** 名前・説明の長さ（0720 の CHECK と同じ値・運営の画面の入力と基盤の保存の口が見る） */
export const SYSTEM_MEMBER_NAME_MAX = 40;
export const SYSTEM_MEMBER_DESCRIPTION_MAX = 200;

/** 一覧の行の状態（DB の CHECK と同じ並び）。止めたメンバーは何もできない */
export const SYSTEM_MEMBER_STATUSES = ["active", "stopped"] as const;
export type SystemMemberStatus = (typeof SYSTEM_MEMBER_STATUSES)[number];

/** 一覧の 1 行 */
export type SystemMemberProfile = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** アイコンの S3 のキー（NULL = アプリに同梱の既定の顔） */
  readonly iconKey: string | null;
  readonly status: SystemMemberStatus;
  /** 使う側がメンバーを指定しないときの名義（1 人だけ） */
  readonly isDefault: boolean;
  /** Piazza のチャンネルに招待できる・参加できる */
  readonly piazzaEnabled: boolean;
  /** メンバーの権限（効くのは処理ごとの上限との交差だけ） */
  readonly scopes: readonly string[];
  readonly sortOrder: number;
};

/** 投稿などの応答に載せる、書いたメンバーの見え方。iconUrl が null なら同梱の既定の顔 */
export type SystemMemberAuthor = {
  readonly id: string;
  readonly name: string;
  readonly iconUrl: string | null;
};

/** メンバーの主体が、どこから動いたか（監査・HITL の判定に使う） */
export const SYSTEM_MEMBER_ORIGINS = ["in-request", "job", "webhook", "callback", "flow-in"] as const;
export type SystemMemberOrigin = (typeof SYSTEM_MEMBER_ORIGINS)[number];

export function toSystemMemberStatus(v: unknown): SystemMemberStatus {
  return v === "active" ? "active" : "stopped";
}
