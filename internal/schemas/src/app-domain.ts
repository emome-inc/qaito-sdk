
export const WEB_HOST_DEV_PORT = 3000;

export function webHostDevPort(): number {
  let nodeEnv: string | undefined;
  let raw: string | undefined;
  try {
    nodeEnv = process.env.NODE_ENV;
    raw = process.env.NEXT_PUBLIC_QAITO_DEV_WEB_PORT;
  } catch {
    return WEB_HOST_DEV_PORT;
  }
  if (nodeEnv === "production" || !raw || !/^\d{1,5}$/.test(raw)) return WEB_HOST_DEV_PORT;
  const port = Number(raw);
  return port >= 1 && port <= 65535 ? port : WEB_HOST_DEV_PORT;
}

/** `appDomain` がローカル開発か（`localhost` / `*.localhost`）。 */
export function isLocalAppDomain(appDomain: string): boolean {
  return appDomain === "localhost" || appDomain.endsWith(".localhost");
}

/**
 * web が受けるホスト（ポータル `{org}.{appDomain}`・業務アプリ・コンソール）の origin。
 * 本番は `https://{subdomain}.{appDomain}`、ローカルは `http://{subdomain}.{appDomain}:{webHostDevPort()}`（既定 3000）。
 * 組み込みの外部アプリ（別ホスト・別ポート）は `./external-apps` の `builtinExternalAppOrigin` を使う。
 */
export function webHostOrigin(subdomain: string, appDomain: string): string {
  return isLocalAppDomain(appDomain)
    ? `http://${subdomain}.${appDomain}:${webHostDevPort()}`
    : `https://${subdomain}.${appDomain}`;
}

export function portalCookieDomain(appDomain: string | null | undefined): string | undefined {
  if (!appDomain || appDomain === "localhost") return undefined;
  return `.${appDomain}`;
}
