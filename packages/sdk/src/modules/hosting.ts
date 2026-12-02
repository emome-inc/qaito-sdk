
import type {
  CreateHostingGithubCandidatesInput,
  CreateHostingProjectInput,
  CreateHostingProjectResult,
  DeleteHostingProjectInput,
  HostingAppLogsParams,
  HostingDatabaseInfo,
  HostingDiff,
  HostingEnvList,
  HostingEnvParams,
  HostingGithub,
  HostingGithubCandidates,
  HostingLinkedAppCheck,
  HostingLinkedAppCheckParams,
  HostingLogPage,
  HostingPermissionContext,
  HostingProject,
  HostingRun,
  HostingRunLogsParams,
  HostingRunSummary,
  ListHostingProjectsParams,
  ListHostingRunsParams,
  PutHostingEnvVarInput,
  StartHostingRunInput,
  UpdateHostingProjectInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

export function createHostingNamespace(tx: SdkTransport) {
  return {
    /** 画面の出し分けの材料（組織の管理者か・作れるか・上限・GitHub のつなぎ）GET /hosting/permission-context */
    permissionContext: () => tx.request<HostingPermissionContext>("GET", "/hosting/permission-context"),
    /** プロジェクト（1 つにアプリとデータベースが入る） */
    projects: {
      /** プロジェクトの一覧（見てよいものだけ）GET /hosting/projects */
      list: (params?: ListHostingProjectsParams) =>
        tx.request<HostingProject[]>("GET", `/hosting/projects${buildQueryString(params)}`),
      /** プロジェクト 1 件 GET /hosting/projects/:id */
      get: (id: string) => tx.request<HostingProject>("GET", `/hosting/projects/${pathParam(id, "id")}`),
      /** プロジェクト 1 件（slug で）GET /hosting/projects/by-slug/:slug */
      getBySlug: (slug: string) =>
        tx.request<HostingProject>("GET", `/hosting/projects/by-slug/${encodeURIComponent(slug)}`),
      /** プロジェクトを作る（組織の管理者だけ。連携アプリの登録・ログイン用の ID・本番環境を作る実行まで）POST /hosting/projects */
      create: (input: CreateHostingProjectInput) =>
        tx.request<CreateHostingProjectResult>("POST", "/hosting/projects", input),
      /** 名前・大きさ・取るブランチを変える（組織の管理者だけ。ブランチはリポジトリにあるかを確かめる）PATCH /hosting/projects/:id */
      update: (id: string, input: UpdateHostingProjectInput) =>
        tx.request<HostingProject>("PATCH", `/hosting/projects/${pathParam(id, "id")}`, input),
      /** 本番環境を削除する（組織の管理者だけ・名前を打たせる）。destroy の実行を返す DELETE /hosting/projects/:id */
      delete: (id: string, input: DeleteHostingProjectInput) =>
        tx.request<HostingRun>("DELETE", `/hosting/projects/${pathParam(id, "id")}`, input),
      /** いまの版と main の差 GET /hosting/projects/:id/diff */
      diff: (id: string) => tx.request<HostingDiff>("GET", `/hosting/projects/${pathParam(id, "id")}/diff`),
      /** 動いているアプリのログ GET /hosting/projects/:id/logs */
      logs: (id: string, params?: HostingAppLogsParams) =>
        tx.request<HostingLogPage>("GET", `/hosting/projects/${pathParam(id, "id")}/logs${buildQueryString(params)}`),
      /** データベースの大きさ・表の一覧・控えの一覧（接続先は返さない）GET /hosting/projects/:id/database */
      database: (id: string) =>
        tx.request<HostingDatabaseInfo>("GET", `/hosting/projects/${pathParam(id, "id")}/database`),
    },
    /** 実行（provision / release / rollback / restore / stop / resume / destroy）と段のログ */
    runs: {
      /** 実行の一覧（新しい順・filter: "deploy" でデプロイだけ）GET /hosting/projects/:id/runs */
      list: (projectId: string, params?: ListHostingRunsParams) =>
        tx.request<HostingRunSummary[]>("GET", `/hosting/projects/${pathParam(projectId, "projectId")}/runs${buildQueryString(params)}`),
      /** 実行を始める（release / rollback はメンバーか管理者、stop / resume / restore は管理者だけ）POST /hosting/projects/:id/runs */
      start: (projectId: string, input: StartHostingRunInput) =>
        tx.request<HostingRun>("POST", `/hosting/projects/${pathParam(projectId, "projectId")}/runs`, input),
      /** 実行 1 件（プロジェクトの中の番号で）GET /hosting/projects/:id/runs/:number */
      getByNumber: (projectId: string, num: number) =>
        tx.request<HostingRun>("GET", `/hosting/projects/${pathParam(projectId, "projectId")}/runs/${pathParam(num, "num")}`),
      /** 実行 1 件（走っていれば今の段まで）GET /hosting/runs/:id */
      get: (id: string) => tx.request<HostingRun>("GET", `/hosting/runs/${pathParam(id, "id")}`),
      /** 段のログ GET /hosting/runs/:id/logs */
      logs: (id: string, params: HostingRunLogsParams) =>
        tx.request<HostingLogPage>("GET", `/hosting/runs/${pathParam(id, "id")}/logs${buildQueryString(params)}`),
    },
    /** つなぐ連携アプリ（QaitoLink で組織が登録したもの。hosting は登録しない） */
    linkedApp: {
      /** 作る前の確かめ（入力した連携アプリのログイン用の ID が、この組織の連携アプリのもので、戻り先が合っていて、ほかのプロジェクトで使われていないか）GET /hosting/linked-app/check */
      check: (params: HostingLinkedAppCheckParams) =>
        tx.request<HostingLinkedAppCheck>("GET", `/hosting/linked-app/check${buildQueryString(params)}`),
    },
    /** GitHub（プロジェクトごとにリポジトリ 1 つと結ぶ・候補は本人が admin のリポジトリ） */
    github: {
      /** GitHub の入口（App の導入の画面・本人の認可の画面）GET /hosting/github */
      get: () => tx.request<HostingGithub>("GET", "/hosting/github"),
      /** リポジトリの候補を引く（GitHub が本人の認可のあと戻す code を渡す・本人が admin のもの・期限 15 分・組織の管理者だけ）POST /hosting/github/candidates */
      createCandidates: (input: CreateHostingGithubCandidatesInput) =>
        tx.request<HostingGithubCandidates>("POST", "/hosting/github/candidates", input),
      /** その人の、期限内のリポジトリの候補（組織の管理者だけ）GET /hosting/github/candidates */
      candidates: () => tx.request<HostingGithubCandidates>("GET", "/hosting/github/candidates"),
    },
    /** 設定（環境変数。変えた設定は次のリリースから効く） */
    env: {
      /** 設定（決まっている設定 + 足した設定。秘密の値は返さない）GET /hosting/projects/:id/env */
      list: (projectId: string, params?: HostingEnvParams) =>
        tx.request<HostingEnvList>("GET", `/hosting/projects/${pathParam(projectId, "projectId")}/env${buildQueryString(params)}`),
      /** 設定を 1 件足す・変える（秘密は値を入れ直す・値は返らない）PUT /hosting/projects/:id/env */
      put: (projectId: string, input: PutHostingEnvVarInput) =>
        tx.request<HostingEnvList>("PUT", `/hosting/projects/${pathParam(projectId, "projectId")}/env`, input),
      /** 設定を消す DELETE /hosting/projects/:id/env/:name */
      delete: (projectId: string, name: string, params?: HostingEnvParams) =>
        tx.request<null>("DELETE", `/hosting/projects/${pathParam(projectId, "projectId")}/env/${encodeURIComponent(name)}${buildQueryString(params)}`),
    },
  };
}
