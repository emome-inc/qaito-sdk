
import type {
  AccessControlAvailableScope,
  AccessControlChangePlan,
  AccessControlGroup,
  AccessControlGroupDetail,
  AccessControlMember,
  AccessControlMemberAccess,
  AccessControlMemberDetail,
  AccessControlPermissionSet,
  CreateAccessControlChangePlanInput,
  ListAccessControlMembersQuery,
  MyFacilitySelection,
  SetMyFacilityInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createAccessControlNamespace(tx: SdkTransport) {
  return {
    /** メンバー（ルートアカウントは出ない） */
    members: {
      /** 一覧（`without_facility: true` で所属事業所の無い人だけ）GET /access-control/members */
      list: (params?: ListAccessControlMembersQuery) =>
        tx.request<AccessControlMember[]>("GET", `/access-control/members${buildQueryString(params)}`),
      /** 1 人 GET /access-control/members/:id */
      get: (id: string) =>
        tx.request<AccessControlMemberDetail>("GET", `/access-control/members/${pathParam(id, "id")}`),
      /** 実効のアクセス（入れる柱・使える機能・アプリ・事業所）GET /access-control/members/:id/access */
      access: (id: string) =>
        tx.request<AccessControlMemberAccess>("GET", `/access-control/members/${pathParam(id, "id")}/access`),
      /** アーカイブ（ログイン無効化・発行済みトークンの失効。自分とルートは 403）POST /access-control/members/:id/archive */
      archive: (id: string) =>
        tx.request<null>("POST", `/access-control/members/${pathParam(id, "id")}/archive`),
      /** グループから外す DELETE /access-control/members/:id/groups/:group_id */
      removeGroup: (id: string, groupId: string) =>
        tx.request<null>("DELETE", `/access-control/members/${pathParam(id, "id")}/groups/${pathParam(groupId, "groupId")}`),
    },
    /** ユーザーグループ（見るだけ） */
    groups: {
      /** 一覧（メンバー数つき）GET /access-control/groups */
      list: () => tx.request<AccessControlGroup[]>("GET", "/access-control/groups"),
      /** パーソナル AI エージェント（Peer）をこのグループで使えるか（人数・切り替えで変わる人数・切り替えはコンソールの画面だけ）GET /access-control/groups/:id/personal-agent */
      personalAgent: (id: string) =>
        tx.request<{ on: boolean; member_count: number; affected: number }>("GET", `/access-control/groups/${pathParam(id, "id")}/personal-agent`),
      /** 1 つ（メンバー・権限セット・柱）GET /access-control/groups/:id */
      get: (id: string) =>
        tx.request<AccessControlGroupDetail>("GET", `/access-control/groups/${pathParam(id, "id")}`),
    },
    /** 権限セット（見るだけ） */
    permissionSets: {
      /** 一覧 GET /access-control/permission-sets */
      list: () => tx.request<AccessControlPermissionSet[]>("GET", "/access-control/permission-sets"),
      /** 1 つ GET /access-control/permission-sets/:id */
      get: (id: string) =>
        tx.request<AccessControlPermissionSet>("GET", `/access-control/permission-sets/${pathParam(id, "id")}`),
      /** 権限セットに入れられる機能（モジュールごと）GET /access-control/available-scopes */
      availableScopes: () =>
        tx.request<AccessControlAvailableScope[]>("GET", "/access-control/available-scopes"),
    },
    /** 権限を変える案（作る → 反映。権限を上げる案は管理コンソールで人が承認する） */
    changePlans: {
      /** 案を作る（権限は変えない。断る行があれば 400 + refused）POST /access-control/change-plans */
      create: (input: CreateAccessControlChangePlanInput) =>
        tx.request<AccessControlChangePlan>("POST", "/access-control/change-plans", input),
      /** 案の一覧（新しい順）GET /access-control/change-plans */
      list: () => tx.request<AccessControlChangePlan[]>("GET", "/access-control/change-plans"),
      /** 案 1 件（差・反映できるか）GET /access-control/change-plans/:id */
      get: (id: string) =>
        tx.request<AccessControlChangePlan>("GET", `/access-control/change-plans/${pathParam(id, "id")}`),
      /** 権限を下げるだけの案を反映（上げる案は 403 + approval_url）POST /access-control/change-plans/:id/apply */
      apply: (id: string) =>
        tx.request<AccessControlChangePlan>("POST", `/access-control/change-plans/${pathParam(id, "id")}/apply`),
    },
    /** 本人の設定事業所（作業する事業所。ログインした本人だけ・管理者でなくてよい） */
    myFacility: {
      /** 今の設定事業所と選べる事業所 GET /access-control/my-facility */
      get: () => tx.request<MyFacilitySelection>("GET", "/access-control/my-facility"),
      /** 変える（選べる事業所だけ）PUT /access-control/my-facility */
      set: (input: SetMyFacilityInput) =>
        tx.request<SetMyFacilityInput>("PUT", "/access-control/my-facility", input),
    },
  };
}
