import { z } from "zod";

export const HOSTING_DYNAMIC_REFERENCE_MARK = "{{";
export function containsCfnDynamicReference(value: string): boolean {
  return value.includes(HOSTING_DYNAMIC_REFERENCE_MARK);
}
export const HOSTING_DYNAMIC_REFERENCE_MESSAGE = "値に {{ は使えません";

/** slug の長さ（サブドメイン・database・ロール・サービスの名前になる）。 */
export const HOSTING_SLUG_MIN = 3;
export const HOSTING_SLUG_MAX = 40;

/**
 * slug に使えない名前。ホスティングのドメイン（`{slug}.qaito.work`）の上で意味を持つもの・
 * 紛らわしいもの・箱の中の名前とぶつかるもの。
 */
export const HOSTING_RESERVED_SLUGS = [
  "www",
  "api",
  "app",
  "apps",
  "admin",
  "console",
  "portal",
  "auth",
  "login",
  "oauth",
  "mail",
  "smtp",
  "static",
  "assets",
  "cdn",
  "status",
  "docs",
  "help",
  "support",
  "qaito",
  "developer",
  "hosting",
  "entrance",
  "internal",
  "system",
  "root",
  "postgres",
  "default",
  "test",
  "localhost",
] as const;

const HOSTING_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/** slug の形（英小文字・数字・ハイフン・3〜40 字・先頭と末尾はハイフンでない・`--` を含まない・予約の名前でない）。 */
export function isValidHostingSlug(value: string): boolean {
  return (
    value.length >= HOSTING_SLUG_MIN &&
    value.length <= HOSTING_SLUG_MAX &&
    HOSTING_SLUG_PATTERN.test(value) &&
    !value.includes("--") &&
    !(HOSTING_RESERVED_SLUGS as readonly string[]).includes(value)
  );
}

export const hostingSlugSchema = z.string().refine(isValidHostingSlug, { message: "slug の形が不正です" });

/** アプリの大きさ。`small` = 0.25 vCPU / 0.5 GB（既定）。 */
export const HOSTING_SIZES = ["small", "medium", "large"] as const;
export type HostingSize = (typeof HOSTING_SIZES)[number];
export const HOSTING_DEFAULT_SIZE: HostingSize = "small";

/** 大きさの中身（画面の表示と上限の比較に使う）。 */
export const HOSTING_SIZE_SPECS: Record<HostingSize, { readonly vcpu: number; readonly memoryMb: number }> = {
  small: { vcpu: 0.25, memoryMb: 512 },
  medium: { vcpu: 0.5, memoryMb: 1024 },
  large: { vcpu: 1, memoryMb: 2048 },
};

/** 大きさの順（上限の比較用）。 */
export function hostingSizeRank(size: HostingSize): number {
  return HOSTING_SIZES.indexOf(size);
}

export const HOSTING_ENVIRONMENTS = ["production", "development"] as const;
export type HostingEnvironment = (typeof HOSTING_ENVIRONMENTS)[number];

/** プロジェクトの状態。 */
export const HOSTING_PROJECT_STATUSES = ["provisioning", "ready", "stopped", "failed", "destroying"] as const;
export type HostingProjectStatus = (typeof HOSTING_PROJECT_STATUSES)[number];

/** データベースの状態。 */
export const HOSTING_DATABASE_STATUSES = ["provisioning", "ready", "failed", "destroyed"] as const;
export type HostingDatabaseStatus = (typeof HOSTING_DATABASE_STATUSES)[number];

/**
 * 実行の種類。どれも同じ「段とログ」の画面で見る。デプロイの一覧に出すのは `release` と `rollback`。
 */
export const HOSTING_RUN_KINDS = ["provision", "release", "rollback", "restore", "stop", "resume", "destroy"] as const;
export type HostingRunKind = (typeof HOSTING_RUN_KINDS)[number];

/** デプロイの一覧に出す実行の種類。 */
export const HOSTING_DEPLOY_RUN_KINDS = ["release", "rollback"] as const satisfies readonly HostingRunKind[];

/** 画面・REST・ツールから始められる実行（`provision` は作るとき、`destroy` は削除の口から始まる）。 */
export const HOSTING_STARTABLE_RUN_KINDS = ["release", "rollback", "stop", "resume", "restore"] as const satisfies readonly HostingRunKind[];
export type HostingStartableRunKind = (typeof HOSTING_STARTABLE_RUN_KINDS)[number];

export const HOSTING_ADMIN_RUN_KINDS = ["stop", "resume", "restore", "destroy", "provision"] as const satisfies readonly HostingRunKind[];

/** 実行の状態（Qaito の DB）。`queued` は入口を呼ぶ前・呼べなかったとき。 */
export const HOSTING_RUN_STATUSES = ["queued", "running", "succeeded", "failed"] as const;
export type HostingRunStatus = (typeof HOSTING_RUN_STATUSES)[number];

/** 実行の状態（入口が返すもの）。 */
export const HOSTING_ENTRANCE_RUN_STATUSES = ["running", "succeeded", "failed"] as const;
export type HostingEntranceRunStatus = (typeof HOSTING_ENTRANCE_RUN_STATUSES)[number];

/** 段の状態。 */
export const HOSTING_STEP_STATUSES = ["pending", "running", "succeeded", "failed", "skipped"] as const;
export type HostingStepStatus = (typeof HOSTING_STEP_STATUSES)[number];

/** 段の key（全部）。 */
export const HOSTING_STEP_KEYS = [
  "fetch",
  "check",
  "build",
  "backup",
  "migrate",
  "swap",
  "verify",
  "database",
  "secrets",
  "service",
  "routing",
  "restore",
] as const;
export type HostingStepKey = (typeof HOSTING_STEP_KEYS)[number];

/** 実行の種類ごとの段の並び（画面の並びはこの順）。 */
export const HOSTING_RUN_STEPS: Record<HostingRunKind, readonly HostingStepKey[]> = {
  release: ["fetch", "check", "build", "backup", "migrate", "swap", "verify"],
  rollback: ["swap", "verify"],
  provision: ["database", "secrets", "service", "routing"],
  restore: ["backup", "restore", "verify"],
  stop: ["service"],
  resume: ["service"],
  destroy: ["backup", "service"],
};

/** 段の見出し（画面の文言。`@qaito/vocabulary` へ移すまでの置き場ではなく、契約の一部として持つ）。 */
export const HOSTING_STEP_LABELS: Record<HostingStepKey, string> = {
  fetch: "コードを取る",
  check: "検査",
  build: "ビルド",
  backup: "スナップショット",
  migrate: "データベースの更新",
  swap: "入れ替え",
  verify: "動作の確認",
  database: "データベースを作る",
  secrets: "秘密を置く",
  service: "サービス",
  routing: "振り分け",
  restore: "スナップショットから戻す",
};

/** 段の記録（`link.hosting_runs.steps` の 1 要素・入口の `getRun` の `steps[]`）。 */
export const hostingStepSchema = z.object({
  key: z.enum(HOSTING_STEP_KEYS),
  status: z.enum(HOSTING_STEP_STATUSES),
  startedAt: z.string().nullable().optional(),
  finishedAt: z.string().nullable().optional(),
});
export type HostingStep = z.infer<typeof hostingStepSchema>;

/** 実行の種類に合わせた、まだ始まっていない段の並び。 */
export function pendingHostingSteps(kind: HostingRunKind): HostingStep[] {
  return HOSTING_RUN_STEPS[kind].map((key) => ({ key, status: "pending", startedAt: null, finishedAt: null }));
}

/** 足した設定の種類。`secret` の値は Qaito の DB に置かない（ホスティングの Secrets Manager にだけ）。 */
export const HOSTING_ENV_KINDS = ["plain", "secret"] as const;
export type HostingEnvKind = (typeof HOSTING_ENV_KINDS)[number];

/** 決まっている設定（ホスティングが登録の内容から導く。画面では見るだけ）。 */
export const HOSTING_FIXED_ENV_NAMES = [
  "APP_SLUG",
  "QAITO_API_BASE_URL",
  "QAITO_ORG",
  "QAITO_CLIENT_ID",
  "QAITO_REDIRECT_URI",
  "NEXT_PUBLIC_APP_NAME",
  "NEXT_PUBLIC_APP_DOMAIN",
  "DATABASE_URL",
] as const;
export type HostingFixedEnvName = (typeof HOSTING_FIXED_ENV_NAMES)[number];

/** 値を画面にも口にも出さない決まった設定（「設定済み」とだけ出す）。 */
export const HOSTING_HIDDEN_FIXED_ENV_NAMES = ["DATABASE_URL"] as const satisfies readonly HostingFixedEnvName[];

/** 足せない名前（完全一致）。 */
export const HOSTING_RESERVED_ENV_NAMES = ["DATABASE_URL", "APP_SLUG", "PORT", "NODE_ENV", "HOSTNAME"] as const;
/** 足せない名前（接頭辞）。 */
export const HOSTING_RESERVED_ENV_PREFIXES = ["QAITO_", "AWS_", "ECS_"] as const;
/** ブラウザに出る名前の接頭辞（秘密として足せない）。 */
export const HOSTING_PUBLIC_ENV_PREFIX = "NEXT_PUBLIC_";

export const HOSTING_ENV_NAME_MAX = 128;
export const HOSTING_ENV_VALUE_MAX = 4096;
/** 1 つのプロジェクト・環境に足せる設定の数。 */
export const HOSTING_ENV_MAX_COUNT = 100;

const HOSTING_ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/;

/** 足してよい名前か（形と予約の両方）。 */
export function isAllowedHostingEnvName(name: string): boolean {
  if (name.length === 0 || name.length > HOSTING_ENV_NAME_MAX) return false;
  if (!HOSTING_ENV_NAME_PATTERN.test(name)) return false;
  if ((HOSTING_FIXED_ENV_NAMES as readonly string[]).includes(name)) return false;
  if ((HOSTING_RESERVED_ENV_NAMES as readonly string[]).includes(name)) return false;
  return !HOSTING_RESERVED_ENV_PREFIXES.some((p) => name.startsWith(p));
}

export const hostingEnvNameSchema = z.string().refine(isAllowedHostingEnvName, { message: "使えない名前です" });

/** 入口の Lambda の名前（`qaito-{env}-link-host-entrance`）。実際に呼ぶ名前は SSM のパラメータから読む。 */
export const HOSTING_ENTRANCE_FUNCTION_SUFFIX = "link-host-entrance";

/** 入口が断るときの `code`。 */
export const HOSTING_ENTRANCE_ERROR_CODES = [
  /** 同じ slug で実行中のものがある（書き込みの action） */
  "RUN_IN_PROGRESS",
  /** 入力の形が違う */
  "INVALID_INPUT",
  /** slug・実行・控え・リポジトリが無い */
  "NOT_FOUND",
  /** 今の状態ではできない（止まっているのにリリース等） */
  "INVALID_STATE",
  /** GitHub のリポジトリを読めない */
  "REPOSITORY_UNAVAILABLE",
  /** GitHub App の鍵がまだ置かれていない（箱の設定待ち） */
  "GITHUB_NOT_CONFIGURED",
  /**
   * GitHub の本人の確かめができない（`listGithubRepositoryCandidates`）。code を本人のトークンに替えられない・
   * GitHub が断った、のどれでも同じ code（どれかは返さない）
   */
  "GITHUB_AUTHORIZATION_FAILED",
  /** 箱の上限（台数・database）に当たった */
  "CAPACITY_EXCEEDED",
  /** 指定のブランチがリポジトリに無い（消された・名前が変わった。`release`・`getDiff`） */
  "BRANCH_NOT_FOUND",
  "COMMIT_NOT_ON_BRANCH",
  /** それ以外 */
  "INTERNAL",
] as const;
export type HostingEntranceErrorCode = (typeof HOSTING_ENTRANCE_ERROR_CODES)[number];

/** GitHub のリポジトリの番号（変わらない ID）。 */
export const githubRepoIdSchema = z.number().int().positive();
/** GitHub App の導入先の番号（installation_id）。 */
export const githubInstallationIdSchema = z.number().int().positive();
/** GitHub が導入のあと戻す一時の code（本人のトークンに替える材料・保存しない）。 */
export const githubOAuthCodeSchema = z.string().min(1).max(200);
/** コミットの SHA（短縮も受ける）。 */
export const commitShaSchema = z.string().regex(/^[0-9a-f]{7,40}$/);

/** ブランチの名前の長さの上限 */
export const HOSTING_BRANCH_MAX = 200;

export function isValidHostingBranch(value: string): boolean {
  return (
    value.length >= 1 &&
    value.length <= HOSTING_BRANCH_MAX &&
    /^[A-Za-z0-9._/-]+$/u.test(value) &&
    !/^[-/.]/u.test(value) &&
    !/[/.]$/u.test(value) &&
    !value.includes("..") &&
    !value.includes("//") &&
    !value.includes("@{") &&
    !value.endsWith(".lock")
  );
}

/** 取るブランチ（プロジェクトごと。既定はリポジトリの既定のブランチ）。 */
export const hostingBranchSchema = z.string().refine(isValidHostingBranch, { message: "ブランチの名前の形が不正です" });
/** 入口の実行の番号（ホスティングの側の実行の参照。中身は入口が決める）。 */
export const executionRefSchema = z.string().min(1).max(2048);
/** ログの続きの目印（入口が決める）。 */
const cursorSchema = z.string().min(1).max(2048);
/** 設定の名前 → 値（`plain` だけ）。 */
const envPlainSchema = z.record(
  z.string().min(1).max(HOSTING_ENV_NAME_MAX),
  z.string().max(HOSTING_ENV_VALUE_MAX).refine((v) => !containsCfnDynamicReference(v), { message: HOSTING_DYNAMIC_REFERENCE_MESSAGE }),
);

/** `provision` に渡すプロジェクトの記録（Qaito の DB から引いたもの。画面から来た値をそのまま渡さない）。 */
export const hostingEntranceProjectSchema = z.object({
  slug: hostingSlugSchema,
  name: z.string().min(1).max(100).refine((v) => !containsCfnDynamicReference(v), { message: HOSTING_DYNAMIC_REFERENCE_MESSAGE }),
  size: z.enum(HOSTING_SIZES),
  repoId: githubRepoIdSchema,
  orgSlug: z.string().min(1).max(100),
  clientId: z.string().min(1).max(200),
});
export type HostingEntranceProject = z.infer<typeof hostingEntranceProjectSchema>;

/** 入口への入力（action ごと）。 */
export const hostingEntranceRequestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("provision"), project: hostingEntranceProjectSchema }),
  z.object({
    action: z.literal("release"),
    slug: hostingSlugSchema,
    name: hostingEntranceProjectSchema.shape.name.optional(),
    /** その組織の GitHub の導入先（hosting が保存した値）。コードはこの導入先のトークンで取る */
    installationId: githubInstallationIdSchema,
    /**
     * 取るブランチ（プロジェクトの記録）。`commit` が無ければ、このブランチの先頭を出す。`commit` を渡したら、入口はそれが
     * このブランチから届くかを必ず確かめ、届かなければ `COMMIT_NOT_ON_BRANCH`（確かめを飛ばす欄は持たない・審査 M-1）
     */
    branch: hostingBranchSchema,
    commit: commitShaSchema.optional(),
    envPlain: envPlainSchema,
    envSecretNames: z.array(z.string().min(1).max(HOSTING_ENV_NAME_MAX)),
  }),
  z.object({
    action: z.literal("rollback"),
    slug: hostingSlugSchema,
    name: hostingEntranceProjectSchema.shape.name.optional(),
    /** その組織の GitHub の導入先（hosting が保存した値）。コードはこの導入先のトークンで取る */
    installationId: githubInstallationIdSchema,
    commitSha: commitShaSchema,
    envPlain: envPlainSchema,
    envSecretNames: z.array(z.string().min(1).max(HOSTING_ENV_NAME_MAX)),
  }),
  z.object({ action: z.literal("stop"), slug: hostingSlugSchema }),
  z.object({ action: z.literal("resume"), slug: hostingSlugSchema }),
  z.object({ action: z.literal("destroy"), slug: hostingSlugSchema }),
  z.object({ action: z.literal("restore"), slug: hostingSlugSchema, backupId: z.string().min(1).max(500) }),
  z.object({ action: z.literal("getRun"), executionRef: executionRefSchema }),
  z.object({
    action: z.literal("getRunLogs"),
    executionRef: executionRefSchema,
    step: z.enum(HOSTING_STEP_KEYS),
    after: cursorSchema.optional(),
    limit: z.number().int().min(1).max(1000).optional(),
  }),
  z.object({
    action: z.literal("getAppLogs"),
    slug: hostingSlugSchema,
    from: z.string().min(1),
    to: z.string().min(1).optional(),
    q: z.string().max(200).optional(),
    after: cursorSchema.optional(),
    limit: z.number().int().min(1).max(1000).optional(),
  }),
  z.object({ action: z.literal("getStatus"), slug: hostingSlugSchema }),
  z.object({ action: z.literal("getDatabase"), slug: hostingSlugSchema }),
  z.object({
    action: z.literal("putSecret"),
    slug: hostingSlugSchema,
    name: z.string().min(1).max(HOSTING_ENV_NAME_MAX),
    value: z.string().max(HOSTING_ENV_VALUE_MAX),
  }),
  z.object({ action: z.literal("deleteSecret"), slug: hostingSlugSchema, name: z.string().min(1).max(HOSTING_ENV_NAME_MAX) }),
  /** GitHub App の公開の情報（つなぐ画面の入口）。App が未設定なら `configured: false`（エラーにしない） */
  z.object({ action: z.literal("getGithubApp") }),
  z.object({ action: z.literal("listGithubRepositoryCandidates"), code: githubOAuthCodeSchema }),
  /** `installationId` はプロジェクトが結んだ GitHub の導入先（hosting がプロジェクトの行に写した値）。差はこの導入先のトークンで読む */
  z.object({
    action: z.literal("getDiff"),
    installationId: githubInstallationIdSchema,
    repoId: githubRepoIdSchema,
    /** 比べる先のブランチ（プロジェクトの記録）。いまの版（base）とこのブランチの先頭の差 */
    branch: hostingBranchSchema,
    base: commitShaSchema.optional(),
  }),
  /**
   * そのブランチがリポジトリにあるか（作るとき・組織の管理者が Git の画面でブランチを変えるとき）。読むだけ。
   * 無ければ `exists: false`（エラーにしない）。リポジトリが読めなければ `REPOSITORY_UNAVAILABLE`
   */
  z.object({ action: z.literal("getBranch"), installationId: githubInstallationIdSchema, repoId: githubRepoIdSchema, branch: hostingBranchSchema }),
]);
export type HostingEntranceRequest = z.infer<typeof hostingEntranceRequestSchema>;
export type HostingEntranceAction = HostingEntranceRequest["action"];
export type HostingEntranceRequestOf<A extends HostingEntranceAction> = Extract<HostingEntranceRequest, { action: A }>;

/** 書き込みの action（`RUN_IN_PROGRESS` の対象・副作用あり）。 */
export const HOSTING_ENTRANCE_WRITE_ACTIONS = [
  "provision",
  "release",
  "rollback",
  "stop",
  "resume",
  "destroy",
  "restore",
  "putSecret",
  "deleteSecret",
] as const satisfies readonly HostingEntranceAction[];

/** 実行を始める action（応答に `executionRef` を返す）。 */
export const HOSTING_ENTRANCE_RUN_ACTIONS = [
  "provision",
  "release",
  "rollback",
  "stop",
  "resume",
  "destroy",
  "restore",
] as const satisfies readonly (HostingEntranceAction & HostingRunKind)[];

const logLineSchema = z.object({ ts: z.string(), text: z.string() });
export type HostingLogLine = z.infer<typeof logLineSchema>;

const runStartedSchema = z.object({ executionRef: executionRefSchema });

export const hostingRepositorySchema = z.object({
  id: githubRepoIdSchema,
  fullName: z.string(),
  defaultBranch: z.string(),
});
export type HostingRepository = z.infer<typeof hostingRepositorySchema>;

/** 入口が返すリポジトリの候補 1 件（本人が admin のもの）。 */
export const hostingGithubCandidateSourceSchema = z.object({
  installationId: githubInstallationIdSchema,
  repoId: githubRepoIdSchema,
  fullName: z.string().min(1).max(200),
  defaultBranch: z.string().min(1).max(200),
});
export type HostingGithubCandidateSource = z.infer<typeof hostingGithubCandidateSourceSchema>;

export const hostingBackupSchema = z.object({
  id: z.string(),
  takenAt: z.string(),
  executionRef: executionRefSchema.optional(),
  bytes: z.number().int().nonnegative(),
});
export type HostingBackup = z.infer<typeof hostingBackupSchema>;

/** 入口の応答の `data`（action ごと）。 */
export const hostingEntranceResponseDataSchemas = {
  provision: runStartedSchema,
  release: runStartedSchema.extend({ commitSha: commitShaSchema, commitTitle: z.string() }),
  rollback: runStartedSchema,
  stop: runStartedSchema,
  resume: runStartedSchema,
  destroy: runStartedSchema,
  restore: runStartedSchema,
  getRun: z.object({
    status: z.enum(HOSTING_ENTRANCE_RUN_STATUSES),
    steps: z.array(hostingStepSchema),
    failure: z.object({ step: z.enum(HOSTING_STEP_KEYS), reason: z.string() }).optional(),
    result: z.object({ commitSha: commitShaSchema }).optional(),
  }),
  getRunLogs: z.object({ lines: z.array(logLineSchema), next: cursorSchema.optional() }),
  getAppLogs: z.object({ lines: z.array(logLineSchema), next: cursorSchema.optional() }),
  getStatus: z.object({
    state: z.enum(["running", "stopped", "absent"]),
    commitSha: commitShaSchema.optional(),
    runningCount: z.number().int().nonnegative(),
  }),
  getDatabase: z.object({
    sizeBytes: z.number().int().nonnegative(),
    tables: z.array(z.object({ name: z.string(), rows: z.number().int().nonnegative(), bytes: z.number().int().nonnegative() })),
    migration: z.string().optional(),
    backups: z.array(hostingBackupSchema),
  }),
  putSecret: z.object({}).optional(),
  deleteSecret: z.object({}).optional(),
  getGithubApp: z.object({
    configured: z.boolean(),
    /** GitHub App の slug（`https://github.com/apps/{slug}`）。未設定なら null */
    slug: z.string().min(1).max(100).nullable(),
    /** 導入の画面（`https://github.com/apps/{slug}/installations/new`・state は付けない）。未設定・見本なら null */
    installUrl: z.string().url().nullable(),
    /** 本人の認可の画面（`https://github.com/login/oauth/authorize?client_id=…`・state は付けない）。未設定・見本なら null */
    authorizeUrl: z.string().url().nullable(),
  }),
  listGithubRepositoryCandidates: z.object({
    /** 認可した本人の GitHub の名前 */
    githubLogin: z.string().min(1).max(100),
    /** 本人が admin で、App が入っているリポジトリ */
    candidates: z.array(hostingGithubCandidateSourceSchema).max(500),
  }),
  getBranch: z.object({
    exists: z.boolean(),
    /** 先頭のコミット（無ければ null） */
    headSha: commitShaSchema.nullable(),
  }),
  getDiff: z.object({
    headSha: commitShaSchema,
    headTitle: z.string(),
    ahead: z.number().int().nonnegative(),
    commits: z.array(z.object({ sha: commitShaSchema, title: z.string() })).max(20),
  }),
} as const satisfies Record<HostingEntranceAction, z.ZodType>;

export type HostingEntranceResponseData<A extends HostingEntranceAction> = z.infer<
  (typeof hostingEntranceResponseDataSchemas)[A]
>;

export const hostingEntranceErrorSchema = z.object({
  ok: z.literal(false),
  code: z.enum(HOSTING_ENTRANCE_ERROR_CODES),
  /** 人が読む理由。秘密・接続先を入れない */
  message: z.string().max(2000),
});
export type HostingEntranceError = z.infer<typeof hostingEntranceErrorSchema>;

export type HostingEntranceResponse<A extends HostingEntranceAction> =
  | { readonly ok: true; readonly data: HostingEntranceResponseData<A> }
  | HostingEntranceError;

/** 入口の応答を action に合わせて確かめる（形が違えば `INTERNAL` の失敗にする）。 */
export function parseHostingEntranceResponse<A extends HostingEntranceAction>(
  action: A,
  raw: unknown,
): HostingEntranceResponse<A> {
  const err = hostingEntranceErrorSchema.safeParse(raw);
  if (err.success) return err.data;
  const okShape = z.object({ ok: z.literal(true), data: z.unknown() }).safeParse(raw);
  if (!okShape.success) return { ok: false, code: "INTERNAL", message: "入口の応答の形が違います" };
  const data = hostingEntranceResponseDataSchemas[action].safeParse(okShape.data.data);
  if (!data.success) return { ok: false, code: "INTERNAL", message: "入口の応答の形が違います" };
  return { ok: true, data: data.data as HostingEntranceResponseData<A> };
}

export const HOSTING_PROJECT_NAME_MAX = 100;
/** 連携アプリのログイン用の ID（`QAITO_CLIENT_ID`・QaitoLink の連携アプリで発行したもの）の長さの上限 */
export const HOSTING_CLIENT_ID_MAX = 200;

const projectNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(HOSTING_PROJECT_NAME_MAX)
  .refine((v) => !containsCfnDynamicReference(v), { message: HOSTING_DYNAMIC_REFERENCE_MESSAGE });
/** 連携アプリのログイン用の ID。前後の空白は落とす（写し間違いを減らす） */
const linkedAppClientIdSchema = z.string().trim().min(1).max(HOSTING_CLIENT_ID_MAX);

export const createHostingProjectSchema = z.object({
  slug: hostingSlugSchema,
  name: projectNameSchema,
  size: z.enum(HOSTING_SIZES).default(HOSTING_DEFAULT_SIZE),
  clientId: linkedAppClientIdSchema,
  candidateId: z.string().uuid(),
  branch: hostingBranchSchema.optional(),
});
export type CreateHostingProjectInput = z.output<typeof createHostingProjectSchema>;

export const updateHostingProjectSchema = z
  .object({
    name: projectNameSchema.optional(),
    size: z.enum(HOSTING_SIZES).optional(),
    branch: hostingBranchSchema.optional(),
  })
  .refine((v) => v.name !== undefined || v.size !== undefined || v.branch !== undefined, {
    message: "変える項目がありません",
  });
export type UpdateHostingProjectInput = z.output<typeof updateHostingProjectSchema>;

/**
 * POST /hosting/github/candidates（組織の管理者だけ）。GitHub が本人の認可のあと Qaito Developer の戻りの口に付けて戻す `code`。
 * hosting は入口に本人の名義で GitHub に聞かせ、本人が admin のリポジトリを候補として保存する（期限 15 分）。`code` は保存しない
 */
export const createHostingGithubCandidatesSchema = z.object({ code: githubOAuthCodeSchema });
export type CreateHostingGithubCandidatesInput = z.output<typeof createHostingGithubCandidatesSchema>;

/** GitHub の入口の様子（GET /hosting/github）。つなぎは組織でなくプロジェクトごと（リポジトリ 1 つ） */
export type HostingGithub = {
  /** ホスティングの側に GitHub App が置かれているか（無ければ作れない） */
  readonly configured: boolean;
  /** GitHub App の導入の画面（App をリポジトリに入れる・承認は GitHub の仕組み）。未設定・見本なら null */
  readonly installUrl: string | null;
  /** 本人の認可の画面（候補を引くため）。state は画面が足す。未設定・見本なら null */
  readonly authorizeUrl: string | null;
};

/** その人のリポジトリの候補（期限 15 分・作るのに使うとその人の候補は消える） */
export type HostingGithubCandidates = {
  /** 認可した本人の GitHub の名前（候補が無ければ null） */
  readonly githubLogin: string | null;
  readonly candidates: readonly { readonly id: string; readonly fullName: string; readonly defaultBranch: string }[];
};

/** GET /hosting/linked-app/check（作る前の確かめ・組織の管理者だけ）。入力された ID と slug で作れるかを返す */
export const hostingLinkedAppCheckQuerySchema = z.object({
  clientId: linkedAppClientIdSchema,
  slug: hostingSlugSchema,
});
export type HostingLinkedAppCheckQuery = z.output<typeof hostingLinkedAppCheckQuerySchema>;

/** 作る前の確かめの結果。作るとき断る理由のコードは `linked_app_not_found` / `linked_app_redirect_mismatch` / `linked_app_in_use` */
export const HOSTING_LINKED_APP_CHECK_STATUSES = ["ok", "not_found", "redirect_mismatch", "in_use"] as const;
export type HostingLinkedAppCheckStatus = (typeof HOSTING_LINKED_APP_CHECK_STATUSES)[number];
export type HostingLinkedAppCheck = {
  readonly status: HostingLinkedAppCheckStatus;
  /** 見つかった連携アプリの名前（見つからなければ null） */
  readonly appName: string | null;
  /** 連携アプリの戻り先に入っていないといけない URL（`https://{slug}.{ドメイン}/api/auth/callback`） */
  readonly expectedRedirectUri: string;
};

/** DELETE /hosting/projects/:id（本番環境を削除・組織の管理者だけ）。名前を打たせる */
export const deleteHostingProjectSchema = z.object({ confirmSlug: z.string().min(1).max(HOSTING_SLUG_MAX) });
export type DeleteHostingProjectInput = z.output<typeof deleteHostingProjectSchema>;

/** GET /hosting/projects */
export const listHostingProjectsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ListHostingProjectsQuery = z.output<typeof listHostingProjectsQuerySchema>;

/** POST /hosting/projects/:id/runs */
export const startHostingRunSchema = z
  .object({
    kind: z.enum(HOSTING_STARTABLE_RUN_KINDS),
    environment: z.enum(HOSTING_ENVIRONMENTS).default("production"),
    /** release: 出すコミット（省略 = main の先頭）。rollback: 戻す先の版（必須） */
    commitSha: commitShaSchema.optional(),
    /** restore: 戻す控え（必須）。名前を打たせる Dialog を通ったことを `confirmSlug` で示す */
    backupId: z.string().min(1).max(500).optional(),
    confirmSlug: z.string().min(1).max(HOSTING_SLUG_MAX).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "rollback" && !v.commitSha) ctx.addIssue({ code: "custom", path: ["commitSha"], message: "戻す先の版が要ります" });
    if (v.kind === "restore" && !v.backupId) ctx.addIssue({ code: "custom", path: ["backupId"], message: "戻す控えが要ります" });
    if (v.kind === "restore" && !v.confirmSlug) ctx.addIssue({ code: "custom", path: ["confirmSlug"], message: "名前の確認が要ります" });
    if (v.kind !== "release" && v.kind !== "rollback" && v.commitSha) {
      ctx.addIssue({ code: "custom", path: ["commitSha"], message: "この実行には版を渡せません" });
    }
  });
export type StartHostingRunInput = z.output<typeof startHostingRunSchema>;

/** GET /hosting/projects/:id/runs */
export const listHostingRunsQuerySchema = z.object({
  /** `deploy` = release と rollback だけ（デプロイの一覧） */
  filter: z.enum(["all", "deploy"]).default("all"),
  environment: z.enum(HOSTING_ENVIRONMENTS).default("production"),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  /** これより小さい番号から（続きを読む） */
  beforeNumber: z.coerce.number().int().positive().optional(),
});
export type ListHostingRunsQuery = z.output<typeof listHostingRunsQuerySchema>;

/** GET /hosting/runs/:id/logs */
export const hostingRunLogsQuerySchema = z.object({
  step: z.enum(HOSTING_STEP_KEYS),
  after: cursorSchema.optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(200),
});
export type HostingRunLogsQuery = z.output<typeof hostingRunLogsQuerySchema>;

/** GET /hosting/projects/:id/logs（動いているアプリのログ） */
export const hostingAppLogsQuerySchema = z.object({
  /** ISO 8601。省略 = 1 時間前から */
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  q: z.string().trim().max(200).optional(),
  after: cursorSchema.optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(200),
});
export type HostingAppLogsQuery = z.output<typeof hostingAppLogsQuerySchema>;

/** GET /hosting/projects/:id/env・DELETE /hosting/projects/:id/env/:name */
export const hostingEnvQuerySchema = z.object({
  environment: z.enum(HOSTING_ENVIRONMENTS).default("production"),
});
export type HostingEnvQuery = z.output<typeof hostingEnvQuerySchema>;

/** PUT /hosting/projects/:id/env（1 件を足す・変える。秘密は値を入れ直す） */
export const putHostingEnvVarSchema = z
  .object({
    name: hostingEnvNameSchema,
    kind: z.enum(HOSTING_ENV_KINDS),
    value: z.string().max(HOSTING_ENV_VALUE_MAX),
    environment: z.enum(HOSTING_ENVIRONMENTS).default("production"),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "secret" && v.name.startsWith(HOSTING_PUBLIC_ENV_PREFIX)) {
      ctx.addIssue({ code: "custom", path: ["name"], message: "ブラウザに出る名前は秘密にできません" });
    }
    if (v.kind === "secret" && v.value.length === 0) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "秘密の値が空です" });
    }
    if (v.kind === "plain" && containsCfnDynamicReference(v.value)) {
      ctx.addIssue({ code: "custom", path: ["value"], message: HOSTING_DYNAMIC_REFERENCE_MESSAGE });
    }
  });
export type PutHostingEnvVarInput = z.output<typeof putHostingEnvVarSchema>;

/** GET /hosting/projects/:id/diff */
export const hostingDiffQuerySchema = z.object({
  environment: z.enum(HOSTING_ENVIRONMENTS).default("production"),
});
export type HostingDiffQuery = z.output<typeof hostingDiffQuerySchema>;

/** プロジェクト（一覧と詳細で同じ形）。 */
export type HostingProject = {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  /** つないでいる連携アプリ（`link.external_apps.id`）。QaitoLink で組織が登録したもの */
  readonly externalAppId: string | null;
  /** つないでいる連携アプリの名前（見えない・消されたときは null） */
  readonly linkedAppName: string | null;
  /** 連携アプリのログイン用の ID（アプリに `QAITO_CLIENT_ID` として渡す・公開してよい） */
  readonly oauthClientId: string | null;
  /** 結んだリポジトリ（作るときに 1 回だけ結ぶ・変えない） */
  readonly githubRepoId: number;
  /** 結んだときの名前（owner/name） */
  readonly githubRepoName: string | null;
  /** 結んだ人の GitHub の名前（その人がリポジトリの admin だった） */
  readonly githubLinkedBy: string | null;
  /** 結んだ日時 */
  readonly githubLinkedAt: string | null;
  /** 取るブランチ（リリースはこのブランチの先頭を出す。組織の管理者が変えられる） */
  readonly branch: string;
  readonly size: HostingSize;
  readonly status: HostingProjectStatus;
  /** 載っている箱の名前 */
  readonly host: string;
  /** アプリの URL（`https://{slug}.{ホスティングのドメイン}`） */
  readonly url: string;
  /** 本番でいま動いている版（最後に成功したリリース・戻し） */
  readonly currentCommitSha: string | null;
  /** 走っている実行（無ければ null） */
  readonly currentRunId: string | null;
  /** 最後のデプロイ（release / rollback） */
  readonly lastDeploy: HostingRunSummary | null;
  /**
   * 本人がこのプロジェクトでできること（api の permissions の答えそのまま = 本人の hosting の scope × 組織の管理者か）。
   * 画面は規則を書き直さず、これを見て出し分ける（押せない理由の言い分けは permission-context の scopes と組み合わせる）
   */
  readonly can: HostingProjectCan;
  readonly createdAt: string;
  readonly updatedAt: string;
};

/** 実行（一覧の 1 行）。 */
export type HostingRunSummary = {
  readonly id: string;
  readonly projectId: string;
  readonly number: number;
  readonly kind: HostingRunKind;
  readonly environment: HostingEnvironment;
  readonly status: HostingRunStatus;
  readonly commitSha: string | null;
  readonly commitTitle: string | null;
  readonly requestedBy: string | null;
  /** 押した人の表示名（引けなければ null） */
  readonly requestedByName: string | null;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
  readonly createdAt: string;
};

/** 実行 1 件（段まで）。 */
export type HostingRun = HostingRunSummary & {
  readonly steps: readonly HostingStep[];
  /** そのときの設定の名前（値は持たない） */
  readonly envNames: readonly string[];
  readonly failureStep: HostingStepKey | null;
  readonly failureReason: string | null;
  /** 入口に届かなかった（`steps` は最後に DB に書いた状態） */
  readonly entranceUnavailable: boolean;
};

/** 設定 1 件。`secret` の値は返さない。 */
export type HostingEnvVar = {
  readonly name: string;
  readonly kind: HostingEnvKind;
  /** `plain` だけ値を返す。`secret` は常に null */
  readonly value: string | null;
  readonly environment: HostingEnvironment;
  readonly updatedBy: string | null;
  readonly updatedAt: string;
};

/** 決まっている設定 1 件（見るだけ）。`DATABASE_URL` は値を出さない。 */
export type HostingFixedEnvVar = {
  readonly name: HostingFixedEnvName;
  /** 値（隠すものは null） */
  readonly value: string | null;
  /** 設定済みか（隠すものの表示用） */
  readonly configured: boolean;
};

export type HostingEnvList = {
  readonly fixed: readonly HostingFixedEnvVar[];
  readonly vars: readonly HostingEnvVar[];
  /** 最後のリリースのあとで設定を変えたか（「リリースすると反映されます」を出す） */
  readonly changedSinceLastRelease: boolean;
};

export type HostingLogPage = {
  readonly lines: readonly HostingLogLine[];
  readonly next: string | null;
  readonly entranceUnavailable: boolean;
};

export type HostingDatabaseInfo = {
  readonly status: HostingDatabaseStatus;
  readonly sizeBytes: number | null;
  readonly tables: readonly { readonly name: string; readonly rows: number; readonly bytes: number }[];
  readonly migration: string | null;
  readonly backups: readonly HostingBackup[];
  readonly entranceUnavailable: boolean;
};

export type HostingDiff = {
  /** 比べたブランチ（プロジェクトの取るブランチ） */
  readonly branch: string;
  readonly currentCommitSha: string | null;
  readonly headSha: string;
  readonly headTitle: string;
  readonly ahead: number;
  readonly commits: readonly { readonly sha: string; readonly title: string }[];
};

/** 本人がプロジェクトでできること（`HostingProject.can`） */
export type HostingProjectCan = {
  /** リリース（hosting:write） */
  readonly release: boolean;
  /** 前の版に戻す（hosting:write） */
  readonly rollback: boolean;
  /** 設定（環境変数）を足す・変える（hosting:write）。消すのは別（deleteEnv） */
  readonly editEnv: boolean;
  /** 設定を消す（hosting:delete） */
  readonly deleteEnv: boolean;
  /** 名前・権限の上限・大きさを変える（hosting:write + 管理者） */
  readonly editGeneral: boolean;
  /** 停止 / 再開（hosting:write + 管理者） */
  readonly stopResume: boolean;
  /** スナップショットから戻す（hosting:write + 管理者） */
  readonly restore: boolean;
  /** 本番環境を削除（hosting:delete + 管理者） */
  readonly destroy: boolean;
};

/** 本人の hosting の scope（permission-context）。押せない理由を「権限が無い」と「管理者でない」に言い分けるための材料 */
export type HostingScopeFlags = { readonly read: boolean; readonly write: boolean; readonly delete: boolean };

export type HostingOrgLimits = {
  readonly maxProjects: number;
  readonly maxSize: HostingSize;
  readonly maxDatabaseBytes: number;
};

/** 上限の行が無い組織の既定（運営の組織には大きな値の行を入れる）。 */
export const HOSTING_DEFAULT_ORG_LIMITS: HostingOrgLimits = {
  maxProjects: 0,
  maxSize: "small",
  maxDatabaseBytes: 0,
};

/** GET /hosting/permission-context（画面の出し分けの材料） */
export type HostingPermissionContext = {
  readonly isOrgAdmin: boolean;
  /** 本人の hosting の scope */
  readonly scopes: HostingScopeFlags;
  readonly canCreateProject: boolean;
  readonly limits: HostingOrgLimits;
  readonly projectCount: number;
  /**
   * 箱のドメイン（本番 `qaito.work`・nonprod `nonprod.qaito.work`）。作る前の URL（`https://{slug}.{domain}`）と戻り先の案内に使う。
   * 画面がビルドの値を持たず、api（照合と同じ値）から読む。決まっていなければ空文字
   */
  readonly domain: string;
};

export type CreateHostingProjectRequest = z.input<typeof createHostingProjectSchema>;
export type StartHostingRunRequest = z.input<typeof startHostingRunSchema>;
export type PutHostingEnvVarRequest = z.input<typeof putHostingEnvVarSchema>;
