import { z } from "zod";

/** 1 つの案に入れられる行の数 */
export const ACCESS_CHANGE_MAX_ROWS = 50;
/** 案の期限（作ってから） */
export const ACCESS_CHANGE_PLAN_TTL_MS = 24 * 60 * 60 * 1000;

const id = z.string().uuid();

export const accessChangeRowSchema = z.discriminatedUnion("op", [
  /** メンバーをグループに入れる（上げる） */
  z.object({ op: z.literal("add_member_to_group"), groupId: id, memberId: id }).strict(),
  /** メンバーをグループから外す（下げる） */
  z.object({ op: z.literal("remove_member_from_group"), groupId: id, memberId: id }).strict(),
  /** グループに権限セットを割り当てる（上げる） */
  z.object({ op: z.literal("assign_permission_set"), groupId: id, permissionSetId: id }).strict(),
  /** グループから権限セットを外す（下げる） */
  z.object({ op: z.literal("remove_permission_set"), groupId: id, permissionSetId: id }).strict(),
  /** 権限セットの機能（scope）を、この集合に置き換える（足すなら上げる） */
  z.object({ op: z.literal("set_permission_set_scopes"), permissionSetId: id, scopes: z.array(z.string().max(100)).max(500) }).strict(),
  /** 権限セットのアプリを、この集合に置き換える（足すなら上げる。アプリは scope ではない） */
  z
    .object({
      op: z.literal("set_permission_set_apps"),
      permissionSetId: id,
      appIds: z.array(id).max(200),
      externalAppIds: z.array(id).max(200),
    })
    .strict(),
  /** グループの柱（console / portal）を、この集合に置き換える（足すなら上げる） */
  z.object({ op: z.literal("set_group_pillars"), groupId: id, pillars: z.array(z.string().max(30)).max(10) }).strict(),
  z.object({ op: z.literal("set_org_admin"), memberId: id, admin: z.boolean() }).strict(),
  /** メンバーの所属事業所を、この集合に置き換える（足すなら上げる） */
  z
    .object({
      op: z.literal("set_member_facilities"),
      memberId: id,
      facilityIds: z.array(id).max(200),
      defaultFacilityId: id.nullable().optional(),
    })
    .strict(),
]);
export type AccessChangeRow = z.infer<typeof accessChangeRowSchema>;
export type AccessChangeOp = AccessChangeRow["op"];

export const accessChangeInputSchema = z.object({ changes: z.array(accessChangeRowSchema).min(1).max(ACCESS_CHANGE_MAX_ROWS) }).strict();
export type AccessChangeInput = z.infer<typeof accessChangeInputSchema>;

export const ACCESS_CHANGE_PLAN_STATUSES = ["pending", "applying", "applied", "partial", "rejected", "expired"] as const;
export type AccessChangePlanStatus = (typeof ACCESS_CHANGE_PLAN_STATUSES)[number];

/** 反映した行ごとの結果 */
export type AccessChangeRowResult = { index: number; result: "applied" | "failed" | "not_run" };
