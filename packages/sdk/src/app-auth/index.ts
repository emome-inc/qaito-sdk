import { isOrgSlug } from "@qaito/schemas/org-registration";
import { isSafeNextPath } from "@qaito/schemas/return-to";
import { PORTAL_CONTEXT_COOKIES, PORTAL_SESSION_COOKIES } from "@qaito/schemas/external-apps";
import { isHostWithinAppDomain, portalCookieDomain, webHostOrigin } from "@qaito/schemas/app-domain";
import { isOpaqueUserToken } from "@qaito/schemas/user-token";
import { ERROR_MESSAGES } from "@qaito/vocabulary/errors";
import { QaitoOAuth, type OAuthTokens, type OAuthTokenStore } from "../auth.js";
import { QaitoClient } from "../client.js";
import { QaitoError } from "../error.js";

export type AppAuthConfig = {
  /**
   * 組み込みキー（`@qaito/schemas/external-apps` の `BUILTIN_EXTERNAL_APPS`。例 `chat` / `piazza`）。
   * 連携アプリ（`clientId` を渡すもの）では cookie の名前にだけ使う（英小文字・数字・ハイフン）
   */
  app: string;
  /**
   * 連携アプリの OAuth 公開クライアント ID（組織がコンソールで登録した鍵の `key_prefix`）。
   * 渡すと組み込みアプリの台帳（`GET /auth/oauth/client`）を引かず、この ID でログインする。
   * クライアントは 1 つの組織に属するので、連携アプリは `defaultOrg` と組み合わせて使う
   */
  clientId?: string;
  /** 組織 ID の既定（`?org=` も覚えている組織も無いときに使う）。連携アプリは登録した組織を入れる */
  defaultOrg?: string;
  /** Qaito API の base URL（サーバー間の呼び出しに使う） */
  apiBaseUrl: string;
  /** `NEXT_PUBLIC_APP_DOMAIN`（ポータル `{org}.{appDomain}` の組み立てに使う） */
  appDomain: string;
  /** このアプリの OAuth callback（組み込みアプリの台帳の redirect URI と一致させる） */
  redirectUri: string;
  /** cookie に Secure を付けるか（本番 true・ローカルの http は false） */
  secureCookies: boolean;
  /** cookie 名の接頭辞（既定 `qaito`） */
  cookiePrefix?: string;
  /** 組織 ID を覚えておく cookie の名前（既定 `{prefix}_{app}_org_slug`） */
  orgCookieName?: string;
  /** callback で氏名と scope を置く cookie（画面の表示用・HttpOnly）。省略時は置かない */
  userCookieName?: string;
  /** モバイル等の Bearer（OAuth のユーザートークン）も BFF で受けるか（既定 false = cookie だけ） */
  acceptBearer?: boolean;
  /** ログイン画面のパス。エラー・組織未入力・サインアウトで組織が分からないときにここへ戻す（既定 `/`）。ログインに成功したあとの既定の戻り先はアプリのトップ `/` */
  homePath?: string;
};

export const ACCESS_EARLY_EXPIRY_SEC = 5 * 60;

export function accessMaxAgeSec(expiresAt: number, now = Date.now()): number {
  const sec = Math.floor((expiresAt - now) / 1000);
  if (!Number.isFinite(sec) || sec <= 0) return 0;
  return Math.max(sec - ACCESS_EARLY_EXPIRY_SEC, Math.floor(sec / 2), 1);
}
/** リフレッシュトークン cookie の寿命（30 日） */
export const REFRESH_MAX_AGE_SEC = 30 * 24 * 3600;
/** 組織 ID cookie の寿命（90 日・次回のログインの省力化） */
export const ORG_MAX_AGE_SEC = 90 * 24 * 3600;
/** 認可フローの一時 cookie の寿命（10 分） */
const FLOW_MAX_AGE_SEC = 600;

/** ログイン画面へ戻すときの `?error=` の値（表示の文言はアプリが決める） */
export const APP_AUTH_ERRORS = {
  orgNotFound: "org_not_found",
  loginUnavailable: "login_unavailable",
  callbackFailed: "callback_failed",
} as const;

/** `POST session` の 401 の `code`（延長できなかった） */
export const SESSION_EXPIRED_CODE = "session_expired";
/** 延長・確かめの口に届かない（通信・5xx・429）。資格は捨てずに、画面が間を空けて試し直す */
export const SESSION_CHECK_UNAVAILABLE_CODE = "SESSION_CHECK_UNAVAILABLE";

/**
 * このアプリが**ポータルのドメインの外**で動くか（`redirectUri` のホストが `appDomain` と同じでもその下でもない）。
 *
 * 外のアプリ（連携アプリの置き場 `{slug}.qaito.work` 等）からは、ポータルのログインの cookie
 * （`Domain=.{appDomain}`）を消す Set-Cookie をブラウザが受け付けない。サインアウトはこれで分ける。
 * `redirectUri` が URL として読めない・`appDomain` が空のときは false（中のアプリと同じ動きのまま）。
 */
export function isOutsidePortalDomain(redirectUri: string, appDomain: string): boolean {
  if (!appDomain) return false;
  let hostname: string;
  try {
    hostname = new URL(redirectUri).hostname;
  } catch {
    return false;
  }
  if (!hostname) return false;
  return !isHostWithinAppDomain(hostname, appDomain);
}

export function parseCookie(cookieHeader: string, name: string): string | undefined {
  const re = new RegExp(`(?:^|;\\s*)${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`);
  return cookieHeader.match(re)?.[1];
}

export function createAppAuth(config: AppAuthConfig) {
  const prefix = config.cookiePrefix ?? "qaito";
  const names = {
    access: `${prefix}_access_token`,
    refresh: `${prefix}_refresh_token`,
    clientId: `${prefix}_oauth_client_id`,
    state: `${prefix}_oauth_state`,
    verifier: `${prefix}_pkce_verifier`,
    next: `${prefix}_login_next`,
    org: config.orgCookieName ?? `${prefix}_${config.app}_org_slug`,
  };
  const home = config.homePath ?? "/";

  function setCookie(name: string, value: string, maxAge: number, domain?: string): string {
    const parts = [`${name}=${value}`, "HttpOnly", "SameSite=Lax", "Path=/", `Max-Age=${maxAge}`];
    if (domain) parts.push(`Domain=${domain}`);
    if (config.secureCookies) parts.push("Secure");
    return parts.join("; ");
  }
  const clearCookie = (name: string, domain?: string) => setCookie(name, "", 0, domain);

  /**
   * 相対の Location で返す（`req.url` の origin は ECS ではバインドアドレス `0.0.0.0` になるため使わない）。
   */
  function redirect(location: string, cookies: string[] = []): Response {
    const headers = new Headers([["Location", location]]);
    for (const c of cookies) headers.append("Set-Cookie", c);
    return new Response(null, { status: 307, headers });
  }
  const homeWith = (param: string, value: string) =>
    `${home}${home.includes("?") ? "&" : "?"}${new URLSearchParams({ [param]: value }).toString()}`;

  function json(body: unknown, status: number, cookies: string[] = []): Response {
    const headers = new Headers([
      ["Content-Type", "application/json"],
      ["Cache-Control", "no-store"],
    ]);
    for (const c of cookies) headers.append("Set-Cookie", c);
    return new Response(JSON.stringify(body), { status, headers });
  }

  function portalOrigin(orgSlug: string): string {
    return webHostOrigin(orgSlug, config.appDomain);
  }

  /** 組織 ID → この組織のこのアプリの OAuth 公開クライアント ID（ログイン前の口）。無ければ null */
  async function resolveClientId(orgSlug: string): Promise<string | null> {
    const r = await resolveClientIdOutcome(orgSlug);
    return r === "not_found" || r === "unavailable" ? null : r;
  }

  /** client_id を引く。組織・アプリが無い（4xx）は `not_found`、届かない（通信・5xx・429）は `unavailable` */
  async function resolveClientIdOutcome(orgSlug: string): Promise<string | "not_found" | "unavailable"> {
    if (config.clientId) return config.clientId;
    try {
      const data = await new QaitoClient({ baseUrl: config.apiBaseUrl }).oauth.client(config.app, orgSlug);
      return data.client_id;
    } catch (error) {
      if (error instanceof QaitoError && error.status >= 400 && error.status < 500 && error.status !== 429) return "not_found";
      return "unavailable";
    }
  }

  /** cookie を書き出す保存先（延長・交換で得たトークンを Set-Cookie に積む） */
  function cookieStore(cookieHeader: string, out: string[]): OAuthTokenStore {
    return {
      load: () => {
        const refreshToken = parseCookie(cookieHeader, names.refresh);
        const accessToken = parseCookie(cookieHeader, names.access);
        if (!refreshToken && !accessToken) return null;
        return { accessToken: accessToken ?? "", refreshToken: refreshToken ?? "", expiresAt: 0 };
      },
      save: (t: OAuthTokens) => {
        out.push(setCookie(names.access, t.accessToken, accessMaxAgeSec(t.expiresAt)));
        out.push(setCookie(names.refresh, t.refreshToken, REFRESH_MAX_AGE_SEC));
      },
      clear: () => {
        out.push(clearCookie(names.access), clearCookie(names.refresh));
      },
    };
  }

  function oauthFor(clientId: string, cookieHeader: string, out: string[]): QaitoOAuth {
    return new QaitoOAuth({
      apiKeyPrefix: clientId,
      baseUrl: config.apiBaseUrl,
      redirectUri: config.redirectUri,
      tokenStore: cookieStore(cookieHeader, out),
    });
  }

  /**
   * リフレッシュトークンで延長し、新しいトークンの Set-Cookie を `out` に積む。延長できたら true。
   * client_id は cookie（callback で保存）を使い、無ければ組織 ID から引き直す。
   */
  /**
   * リフレッシュトークンの cookie で延長する。結果は 3 つ（`QaitoOAuth.refreshTokenWithOutcome` と同じ）:
   * `ok`（Set-Cookie を `out` に積む）/ `invalid`（資格が無効）/ `unavailable`（確かめられない。資格は捨てない）
   */
  async function refreshInto(
    cookieHeader: string,
    out: string[],
  ): Promise<{ outcome: "ok"; accessToken: string } | { outcome: "invalid" | "unavailable" }> {
    if (!parseCookie(cookieHeader, names.refresh)) return { outcome: "invalid" };
    let clientId = parseCookie(cookieHeader, names.clientId) ?? null;
    if (!clientId) {
      const org = parseCookie(cookieHeader, names.org);
      if (!isOrgSlug(org)) return { outcome: "invalid" };
      const resolved = await resolveClientIdOutcome(org);
      if (resolved === "unavailable" || resolved === "not_found") return { outcome: resolved === "unavailable" ? "unavailable" : "invalid" };
      clientId = resolved;
      out.push(setCookie(names.clientId, clientId, REFRESH_MAX_AGE_SEC));
    }
    const oauth = oauthFor(clientId, cookieHeader, out);
    await oauth.restore();
    const outcome = await oauth.refreshTokenWithOutcome();
    const accessToken = oauth.getAccessToken();
    if (outcome === "ok" && accessToken) return { outcome: "ok", accessToken };
    return { outcome: outcome === "ok" ? "invalid" : outcome };
  }

  /** `valid` = 使える / `invalid` = サーバが拒否した / `unknown` = 確かめられなかった */
  async function verify(userToken: string): Promise<"valid" | "invalid" | "unknown"> {
    try {
      await new QaitoClient({ baseUrl: config.apiBaseUrl, userToken }).oauth.userinfo();
      return "valid";
    } catch (error) {
      if (error instanceof QaitoError && (error.status === 401 || error.status === 404)) return "invalid";
      return "unknown";
    }
  }

  /**
   * ログインを始める組織。アプリが覚えている組織、無ければポータルが親ドメインに置いた組織 ID の cookie。
   * ポータルの組織 ID は資格情報ではなく「どの組織で認可を始めるか」の手がかりで、入ってよいかはポータルの認可が決める。
   * これがあるので、ポータルにログインしていれば、アプリを直接開いても組織 ID を聞かずに入れる
   */
  function rememberedOrg(cookieHeader: string): string | undefined {
    for (const name of [names.org, PORTAL_SESSION_COOKIES.orgSlug]) {
      const org = parseCookie(cookieHeader, name);
      if (isOrgSlug(org)) return org;
    }
    return undefined;
  }

  /** GET login — `?org=`（無ければ覚えている組織）でポータルの認可へ送る。`?next=` はログイン後の戻り先（相対パス） */
  async function login(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const cookieHeader = req.headers.get("cookie") ?? "";
    const org = url.searchParams.get("org") ?? rememberedOrg(cookieHeader) ?? config.defaultOrg;
    if (!isOrgSlug(org)) return redirect(homeWith("need_org", "1"));

    const clientId = await resolveClientId(org);
    if (!clientId) return redirect(homeWith("error", APP_AUTH_ERRORS.orgNotFound));

    let authorizeUrl: string;
    let state: string;
    let codeVerifier: string;
    try {
      ({ url: authorizeUrl, state, codeVerifier } = await oauthFor(clientId, "", []).getAuthorizationUrl({
        portalBaseUrl: portalOrigin(org),
      }));
    } catch {
      return redirect(homeWith("error", APP_AUTH_ERRORS.loginUnavailable));
    }

    const next = url.searchParams.get("next");
    return redirect(authorizeUrl, [
      setCookie(names.state, state, FLOW_MAX_AGE_SEC),
      setCookie(names.verifier, codeVerifier, FLOW_MAX_AGE_SEC),
      setCookie(names.clientId, clientId, REFRESH_MAX_AGE_SEC),
      setCookie(names.org, org, ORG_MAX_AGE_SEC),
      ...(isSafeNextPath(next) ? [setCookie(names.next, encodeURIComponent(next), FLOW_MAX_AGE_SEC)] : []),
    ]);
  }

  /** GET callback — state を確かめ、認可コードをトークンに交換して cookie に置き、戻り先へ */
  async function callback(req: Request): Promise<Response> {
    const cookieHeader = req.headers.get("cookie") ?? "";
    const expectedState = parseCookie(cookieHeader, names.state);
    const verifier = parseCookie(cookieHeader, names.verifier);
    const clientId = parseCookie(cookieHeader, names.clientId);
    if (!expectedState || !clientId) return redirect(homeWith("error", APP_AUTH_ERRORS.callbackFailed));

    const out: string[] = [];
    const oauth = oauthFor(clientId, "", out);
    try {
      await oauth.handleCallback(req.url, expectedState, verifier);
    } catch (error) {
      console.error(
        JSON.stringify({
          level: "error",
          event: "app_auth_callback_failed",
          app: config.app,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      return redirect(homeWith("error", APP_AUTH_ERRORS.callbackFailed));
    }

    const user = oauth.getUser();
    if (config.userCookieName && user) {
      out.push(
        setCookie(
          config.userCookieName,
          encodeURIComponent(JSON.stringify({ name: user.name, scopes: user.scopes })),
          REFRESH_MAX_AGE_SEC,
        ),
      );
    }

    let location = "/";
    const nextRaw = parseCookie(cookieHeader, names.next);
    if (nextRaw) {
      try {
        const next = decodeURIComponent(nextRaw);
        if (isSafeNextPath(next)) location = next;
      } catch {
      }
    }
    out.push(clearCookie(names.state), clearCookie(names.verifier), clearCookie(names.next));
    return redirect(location, out);
  }

  /** POST refresh — 延長だけを行う（画面は session を使う） */
  async function refresh(req: Request): Promise<Response> {
    const out: string[] = [];
    const r = await refreshInto(req.headers.get("cookie") ?? "", out);
    if (r.outcome === "unavailable") return json({ success: false, code: SESSION_CHECK_UNAVAILABLE_CODE }, 503);
    if (r.outcome === "invalid") return json({ success: false, code: SESSION_EXPIRED_CODE }, 401);
    return json({ success: true }, 200, out);
  }

  /**
   * POST session — ログインセッションが使えるかを**サーバ側で**確かめ、必要なら延長する。
   * 200 = 使える / 401 `session_expired` = 延長できない（死んだ access cookie は消す）/ 503 = 確かめられない。
   */
  async function session(req: Request): Promise<Response> {
    const cookieHeader = req.headers.get("cookie") ?? "";
    const accessToken = parseCookie(cookieHeader, names.access);
    if (accessToken) {
      const verdict = await verify(accessToken);
      if (verdict === "valid") return json({ success: true }, 200);
      if (verdict === "unknown") return json({ success: false, code: SESSION_CHECK_UNAVAILABLE_CODE }, 503);
    }
    const expired = () =>
      json({ success: false, code: SESSION_EXPIRED_CODE }, 401, accessToken ? [clearCookie(names.access)] : []);

    const out: string[] = [];
    const r = await refreshInto(cookieHeader, out);
    if (r.outcome === "unavailable") return json({ success: false, code: SESSION_CHECK_UNAVAILABLE_CODE }, 503);
    if (r.outcome !== "ok") return expired();
    if ((await verify(r.accessToken)) === "invalid") return json({ success: false, code: SESSION_EXPIRED_CODE }, 401, [clearCookie(names.access)]);
    return json({ success: true }, 200, out);
  }

  /**
   * POST logout — サインアウト。応答の `signinUrl` へ画面を送る。
   *
   * 1. 本人のトークンでサーバ側を失効させる（アクセスとリフレッシュは同じ行なので 1 本で両方止まる・qaito#651）
   * 2. アプリの cookie を消す
   * 3. **ポータルのログインの cookie も消す。** 残すと、次に開いたとき OAuth の認可がポータルのログインを
   *    見つけ、同意画面も無い（自社アプリ）ので、ログイン画面を一度も出さずに前の人のまま入ってしまう。
   *    端末を共用する現場では、職員 B が職員 A のアカウントで入る事故になる
   * 4. 行き先は、覚えている組織のポータルのログイン画面（組織が分からなければアプリのログイン画面）
   *
   * **ポータルのドメインの外で動くアプリ**（`isOutsidePortalDomain`。連携アプリの置き場 `{slug}.qaito.work` 等）は
   * 3 ができない（ブラウザが `Domain=.{appDomain}` の Set-Cookie を受け付けない）。効かない Set-Cookie は出さず、
   * 行き先を組織のポータルの**サインアウトの確認ページ**（`/signout`）にする。ポータルのログインは、そこで本人が
   * ボタンを押して終わらせる（GET では消さない。別サイトからの遷移で消せると CSRF になる）
   *
   * サーバー側で失効できなくても、ブラウザのサインアウトは止めない（200 で cookie を消す）。**デスクトップの殻**
   * （印のヘッダー `X-Qaito-Desktop: logout`）にだけは、失効が済まなかった（失敗した・アプリのログインがまだ無い・もう
   * 切れている）ことを 502 で返し、cookie を残す ── 殻は手元を自分で消すので、残した資格でポータルの口からやり直せる
   */
  async function logout(req: Request): Promise<Response> {
    const cookieHeader = req.headers.get("cookie") ?? "";
    const out: string[] = [];
    const oauth = oauthFor(parseCookie(cookieHeader, names.clientId) ?? config.app, cookieHeader, out);
    const revoked = (await oauth.restore()) && (await oauth.revokeToken());
    if (!revoked && req.headers.get("x-qaito-desktop") === "logout") return json({ success: false, code: "REVOKE_FAILED" }, 502);

    for (const name of [names.access, names.refresh, names.clientId, names.state, names.verifier, names.next]) {
      out.push(clearCookie(name));
    }
    if (config.userCookieName) out.push(clearCookie(config.userCookieName));
    if (isOutsidePortalDomain(config.redirectUri, config.appDomain)) {
      const org = [parseCookie(cookieHeader, names.org), config.defaultOrg].find((v) => isOrgSlug(v));
      return json({ success: true, signinUrl: org ? `${portalOrigin(org)}/signout` : home }, 200, out);
    }
    const domain = portalCookieDomain(config.appDomain);
    for (const name of [...Object.values(PORTAL_SESSION_COOKIES), ...Object.values(PORTAL_CONTEXT_COOKIES)]) {
      out.push(clearCookie(name, domain));
      if (domain) out.push(clearCookie(name));
    }
    const org = parseCookie(cookieHeader, names.org);
    const signinUrl = isOrgSlug(org) ? `${portalOrigin(org)}/signin` : home;
    return json({ success: true, signinUrl }, 200, out);
  }

  /** リクエストからユーザートークンを取り出す（cookie。`acceptBearer` なら Bearer も）。無ければ undefined */
  function getUserToken(req: Request): string | undefined {
    const fromCookie = parseCookie(req.headers.get("cookie") ?? "", names.access);
    if (fromCookie) return fromCookie;
    if (!config.acceptBearer) return undefined;
    const authHeader = req.headers.get("authorization") ?? "";
    const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    return isOpaqueUserToken(bearer) ? bearer : undefined;
  }

  /** BFF の入口用。トークンがあれば文字列、無ければ 401 の Response を返す */
  function requireUserToken(req: Request): string | Response {
    return getUserToken(req) ?? json({ success: false, error: ERROR_MESSAGES.unauthorized, code: "UNAUTHORIZED" }, 401);
  }

  /** 覚えている組織 ID（アプリの cookie、無ければポータルの組織 ID の cookie。形が崩れていれば undefined） */
  function getOrgSlug(req: Request): string | undefined {
    return rememberedOrg(req.headers.get("cookie") ?? "");
  }

  return {
    login,
    callback,
    refresh,
    session,
    logout,
    getUserToken,
    requireUserToken,
    getOrgSlug,
    /** その組織のポータルの origin（「ポータルへ戻る」の行き先） */
    portalOrigin,
    /** cookie の名前（画面の分岐で読むため） */
    cookieNames: names,
  };
}

export type AppAuth = ReturnType<typeof createAppAuth>;
