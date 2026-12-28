# @qaito/sdk

Qaito プラットフォームの TypeScript クライアントです。
API を呼ぶ部品と、Qaito のログインを Next.js のアプリにつなぐ部品が入っています。

- [インストール](#インストール)
- [入口](#入口)
- [API クライアント（QaitoClient）](#api-クライアントqaitoclient)
- [ログインをつなぐ（@qaito/sdk/app-auth）](#ログインをつなぐqaitosdkapp-auth)
- [ログインを保つ（@qaito/sdk/app-auth/session-guard）](#ログインを保つqaitosdkapp-authsession-guard)
- [連携アプリの確認用の応答（@qaito/sdk/verify）](#連携アプリの確認用の応答qaitosdkverify)
- [権限とトークンの扱い](#権限とトークンの扱い)
- [版の方針](#版の方針)

## インストール

```sh
npm install @qaito/sdk
# または
pnpm add @qaito/sdk
```

Node.js 20 以上で動きます。ESM だけを配っています。

## 入口

| import | 中身 | 使う場所 |
|---|---|---|
| `@qaito/sdk` | API クライアント（`QaitoClient`）・エラー（`QaitoError`）・OAuth（`QaitoOAuth`）・型 | サーバー |
| `@qaito/sdk/app-auth` | Qaito のログイン（OAuth2 + PKCE）を Next.js の Route Handler につなぐ | サーバー |
| `@qaito/sdk/app-auth/session-guard` | ログインを保つ（延長・401 のときの再送・期限切れでログインへ戻す） | ブラウザ |
| `@qaito/sdk/verify` | 連携アプリの登録のときに Qaito が確かめに来る応答（`/.well-known/qaito-app`） | サーバー |

## API クライアント（QaitoClient）

### 作り方

ログインした人のトークン（`userToken`）を渡して作ります。トークンは下の
[app-auth](#ログインをつなぐqaitosdkapp-auth) の `getUserToken` で取り出せます。

```ts
import { QaitoClient } from "@qaito/sdk";

const qaito = new QaitoClient({
  baseUrl: "https://api.app.qaito.ai",
  userToken,
});

const facilities = await qaito.facility.facilities.list();
```

| 設定 | 型 | 意味 |
|---|---|---|
| `baseUrl` | `string` | Qaito API の URL。省略すると `https://api.app.qaito.ai` |
| `userToken` | `string` | ログインした人のトークン。この人の名前と権限で API を呼びます |
| `workingFacilityId` | `string` | 作業中の事業所の ID。記録を作るときに事業所を省くと、この事業所で作ります。見てよい範囲の外なら無視されます |
| `apiKey` | `string` | API キー（機械どうしの連携用）。`userToken` と一緒に渡すと「このキーで、この人として」呼びます。**秘密です。ブラウザに出さないでください** |
| `apiKeyPrefix` | `string` | 公開クライアント ID（PKCE で OAuth2 のログインをするとき） |
| `redirectUri` | `string` | OAuth2 のコールバックの URL。渡すと `qaito.auth`（`QaitoOAuth`）が使えます |
| `onTokensChanged` | `(tokens) => void` | OAuth2 のトークンが延長で入れ替わったときに呼ばれます（保存に使う） |
| `defaultHeaders` | `Record<string, string>` | すべての呼び出しに足すヘッダー。認証のヘッダーは上書きできません |

Next.js のアプリでは、自分で OAuth2 を組むより [app-auth](#ログインをつなぐqaitosdkapp-auth) を使うのが簡単です。

### エラー

API が失敗を返すと `QaitoError` を投げます。

| プロパティ | 意味 |
|---|---|
| `message` | エラーの文（画面に出してよい文） |
| `status` | HTTP のステータス（`401` = ログインが切れた / `403` = 権限が無い / `404` = 見つからない・見てよい範囲の外 / `0` = 届かなかった など） |
| `code` | エラーの種類のコード（ある場合） |
| `reason` | 細かい権限で断られた理由のコード（`403` のとき・ある場合） |
| `details` | もう一度試すときに使う情報（ある場合） |

```ts
import { QaitoClient, QaitoError } from "@qaito/sdk";

try {
  await qaito.calendar.events.get(eventId);
} catch (error) {
  if (error instanceof QaitoError && error.status === 404) {
    // 無い、または見てよい範囲の外
  } else {
    throw error;
  }
}
```

### 名前空間

API はモジュールごとの名前空間に分かれています（`qaito.{名前空間}.{リソース}.{操作}`）。
多くのリソースは `list` / `get` / `create` / `update` / `delete` を持ちます。
呼べるかどうかは、ログインした人の権限で決まります。

**台帳**

| 名前空間 | 中身 |
|---|---|
| `client` | 利用者台帳（利用者・家族・医療・書類・予定・受給者証 など） |
| `insurance` | 保険者・被保険者の情報 |
| `customer` | 顧客管理（相談から契約までの流れ） |
| `intake` | 利用者の一括取り込み |
| `contracts` | 契約と請求先 |
| `staff` | 職員台帳（資格・配置・雇用・健診 など） |
| `jobRole` | 職員の役割 |
| `facility` | 事業所・車両 |
| `company` | 会社（法人） |
| `medicalInstitution` | 医療機関 |
| `careOffice` | 居宅介護支援事業所 |
| `contact` | 関係先 |
| `medication` | 薬のマスタ |
| `reference` | 全国のマスタ |

**サービスと記録**

| 名前空間 | 中身 |
|---|---|
| `assessment` | アセスメント |
| `careplan` | ケアプラン |
| `dayservicePlan` / `trainingPlan` / `homecarePlan` / `equipmentPlan` / `nursingPlan` / `rehabPlan` | サービスごとの計画書 |
| `monitoring` / `evaluation` | 計画のモニタリング・評価 |
| `pdf` | 計画書の PDF |
| `schedule` | 利用予定 |
| `shift` | シフト |
| `transportPlan` / `transportLog` | 送迎の計画と記録 |
| `dayserviceDaily` | 通所介護の日々の記録 |
| `equipmentRental` | 福祉用具の貸与 |
| `nursing` | 訪問看護 |
| `clinicalRecord` | 臨床の情報（傷病名・医師の指示 など） |
| `careplanLink` | ケアプランデータ連携 |
| `carerecord` / `vitals` / `training` / `contactnote` | ケア記録・バイタル・訓練・連絡帳 |
| `mediaLog` | 写真・動画・録音の記録 |
| `videoAnalysis` | 映像の分析 |

**請求と分析**

| 名前空間 | 中身 |
|---|---|
| `claims` | 国保連への請求 |
| `riyohyo` | 利用票・提供票 |
| `life` | LIFE の提出 |
| `dailyClosing` / `dailyClosingBudget` | 日次締めと予算 |
| `analytics` / `alerts` | 記録の分析・要対応のお知らせ |
| `forms` | 帳票の様式と出力の履歴 |

**連絡とコミュニケーション**

| 名前空間 | 中身 |
|---|---|
| `message` | 社内メッセージ（チャンネル・投稿・リアクション・スレッド など） |
| `announcement` | お知らせ |
| `directive` | 業務連絡 |
| `feedback` | ご意見箱 |
| `calendar` | カレンダー（予定・参加者・共有・空き時間 など） |
| `library` | Qaito ライブラリ（組織・事業所・個人の置き場のフォルダとページ・公開 / 非公開と見せる人・検索・複製・公式） |
| `meeting` / `meetingRecording` | 会議と会議の録音 |
| `phone` / `phoneRecording` | 電話の受付と録音 |

**基盤**

| 名前空間 | 中身 |
|---|---|
| `oauth` | ログインした本人の情報（`userinfo`） |
| `organization` | 組織の設定 |
| `accessControl` | 権限の管理 |
| `integration` | 外部アプリとの連携 |
| `storage` | ファイルの保管（Qaito ドライブ） |
| `map` | 住所と位置・郵便番号 |
| `voice` | 音声入力（音声から文字へ） |
| `usage` | 本人の AI の使用量 |
| `chat` / `llm` | AI チャット |
| `devices` / `talk` / `device` | 音声デバイス |
| `apps` / `modules` / `tools` | 棚に並ぶアプリ・モジュール・ツールの一覧 |

### よく使う呼び出し

```ts
// ログインした本人
const me = await qaito.oauth.userinfo();
console.log(me.name, me.organization_name);

// 事業所の一覧
const facilities = await qaito.facility.facilities.list();

// 利用者を名前で探す・1 件取る
const clients = await qaito.client.clients.search("山田");
const client = await qaito.client.clients.get(clients[0].id);

// 自分に紐づく職員
const staff = await qaito.staff.getMe(); // 紐づいていなければ null

// 期間の予定（JST の日付・両端を含む）
const events = await qaito.calendar.events.list({ from: "2026-11-01", to: "2026-11-30" });

// メッセージのチャンネルと投稿
const channels = await qaito.message.channels.list();
const posts = await qaito.message.messages.list(channels[0].id);
await qaito.message.messages.create(channels[0].id, { content: "おはようございます" });
```

主な型は `@qaito/sdk` から import できます（例: `import type { Client, Facility, UserInfo } from "@qaito/sdk"`）。

## ログインをつなぐ（@qaito/sdk/app-auth）

Qaito のログイン（OAuth2 + PKCE）を、Next.js（App Router）のアプリにつなぎます。

- ログインの画面は Qaito のポータルが出します。アプリはパスワードを扱いません
- トークンは**アプリ自身のドメインの HttpOnly cookie** に置きます
- 組み立ては Web 標準の `Request` → `Response` です（`next` に依存しません）
- 設定はすべて引数で渡します（SDK は環境変数を読みません）

### 1. 設定を 1 か所に書く

連携アプリ（組織が管理コンソールで登録したアプリ）は、登録のときに発行された
**OAuth クライアント ID**（`clientId`）と、登録した組織の ID（`defaultOrg`）を渡します。

```ts
// src/lib/auth.ts
import { createAppAuth } from "@qaito/sdk/app-auth";

export const auth = createAppAuth({
  app: "my-app",
  clientId: process.env.QAITO_CLIENT_ID!,
  defaultOrg: process.env.QAITO_ORG!,
  apiBaseUrl: "https://api.app.qaito.ai",
  appDomain: "app.qaito.ai",
  redirectUri: "https://my-app.example.com/api/auth/callback",
  secureCookies: process.env.NODE_ENV === "production",
  homePath: "/signin",
});
```

Qaito に組み込まれたアプリは `clientId` を渡さず、`app` に組み込みのキーを入れます。
このときクライアント ID は、組織ごとに Qaito から引きます。

| 設定 | 必須 | 意味 |
|---|---|---|
| `app` | ○ | アプリの名前（英小文字・数字・ハイフン）。cookie の名前に使います。組み込みアプリでは組み込みのキー |
| `clientId` | 連携アプリは ○ | OAuth クライアント ID。渡すとこの ID でログインします |
| `defaultOrg` | | 組織 ID の既定。`?org=` も覚えている組織も無いときに使います。連携アプリは登録した組織を入れます |
| `apiBaseUrl` | ○ | Qaito API の URL（サーバーから呼ぶ） |
| `appDomain` | ○ | Qaito のドメイン（`app.qaito.ai`）。ポータル `{組織ID}.{appDomain}` の組み立てに使います |
| `redirectUri` | ○ | このアプリのコールバックの URL。登録した URL と完全に一致させます |
| `secureCookies` | ○ | cookie に `Secure` を付けるか。本番は `true`、手元の http は `false` |
| `homePath` | | ログイン画面のパス（既定 `/`）。エラーや組織の入力が要るときに戻す先です |
| `cookiePrefix` | | cookie の名前の頭（既定 `qaito`） |
| `orgCookieName` | | 組織 ID を覚える cookie の名前 |
| `userCookieName` | | ログインした人の氏名と scope を置く cookie の名前（画面の表示用）。省くと置きません |
| `acceptBearer` | | モバイルなどから `Authorization: Bearer` で来たトークンも受けるか（既定 `false`） |

### 2. Route Handler を並べる

`/api/auth/{login,callback,refresh,session,logout}` に置きます。

```ts
// src/app/api/auth/login/route.ts
import { auth } from "@/lib/auth";
export const GET = (req: Request) => auth.login(req);
```

```ts
// src/app/api/auth/callback/route.ts
import { auth } from "@/lib/auth";
export const GET = (req: Request) => auth.callback(req);
```

```ts
// src/app/api/auth/refresh/route.ts
import { auth } from "@/lib/auth";
export const POST = (req: Request) => auth.refresh(req);
```

```ts
// src/app/api/auth/session/route.ts
import { auth } from "@/lib/auth";
export const POST = (req: Request) => auth.session(req);
```

```ts
// src/app/api/auth/logout/route.ts
import { auth } from "@/lib/auth";
export const POST = (req: Request) => auth.logout(req);
```

| パス | メソッド | すること |
|---|---|---|
| `/api/auth/login` | GET | ポータルのログインへ送ります。`?org=` で組織、`?next=` でログイン後の戻り先（相対パス） |
| `/api/auth/callback` | GET | 認可コードをトークンに替えて cookie に置き、戻り先へ |
| `/api/auth/refresh` | POST | 延長だけをします |
| `/api/auth/session` | POST | ログインが使えるかをサーバーで確かめ、要れば延長します。`200` = 使える / `401`（`code: "session_expired"`）= 延長できない / `503` = 確かめられない |
| `/api/auth/logout` | POST | トークンを失効させ、cookie を消します。応答の `signinUrl` へ画面を送ってください |

ログインに失敗すると `homePath` に `?error=` を付けて戻します。値は `APP_AUTH_ERRORS`
（`org_not_found` / `login_unavailable` / `callback_failed`）です。組織が分からないときは `?need_org=1` です。
文言はアプリで決めてください。

サインアウトのボタンの例です。

```ts
const res = await fetch("/api/auth/logout", { method: "POST" });
const { signinUrl } = (await res.json()) as { signinUrl: string };
window.location.href = signinUrl;
```

### 3. API を呼ぶ（BFF）

Route Handler や Server Component で、cookie からトークンを取り出して `QaitoClient` に渡します。

```ts
// src/app/api/facilities/route.ts
import { QaitoClient, QaitoError } from "@qaito/sdk";
import { auth } from "@/lib/auth";

export async function GET(req: Request) {
  const token = auth.requireUserToken(req); // 無ければ 401 の Response
  if (token instanceof Response) return token;

  const qaito = new QaitoClient({ baseUrl: "https://api.app.qaito.ai", userToken: token });
  try {
    return Response.json({ success: true, data: await qaito.facility.facilities.list() });
  } catch (error) {
    const status = error instanceof QaitoError ? error.status || 502 : 500;
    return Response.json({ success: false, error: "読み込めませんでした" }, { status });
  }
}
```

| 補助 | 返すもの |
|---|---|
| `auth.getUserToken(req)` | トークン（無ければ `undefined`） |
| `auth.requireUserToken(req)` | トークン、または 401 の `Response` |
| `auth.getOrgSlug(req)` | 覚えている組織 ID |
| `auth.portalOrigin(orgSlug)` | その組織のポータルの URL（「ポータルへ戻る」の行き先） |
| `auth.cookieNames` | cookie の名前（`access` / `refresh` / `org` など） |

Server Component では `next/headers` の cookie を `Request` にして渡せます。

```ts
import { cookies } from "next/headers";
import { auth } from "@/lib/auth";

const jar = await cookies();
const token = auth.getUserToken(new Request("http://localhost", { headers: { cookie: jar.toString() } }));
```

### 4. 未ログインを止める（proxy.ts）

`proxy.ts`（Next.js 16。15 までは `middleware.ts`）で、cookie が無ければログインへ送ります。
見るのは **cookie があるかだけ** です。トークンが正しいかは API が決めます。

```ts
// src/proxy.ts
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

const PUBLIC_PATHS = ["/signin", "/.well-known/qaito-app"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/") || PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  const names = auth.cookieNames;
  const hasAccess = Boolean(request.cookies.get(names.access)?.value);
  const hasRefresh = Boolean(request.cookies.get(names.refresh)?.value);
  if (hasAccess || hasRefresh) return NextResponse.next();

  // Server Action の POST はリダイレクトしない（action が 401 を返す）
  if (request.method !== "GET") return NextResponse.next();
  const params = new URLSearchParams({ next: `${pathname}${search}` });
  return NextResponse.redirect(new URL(`/api/auth/login?${params.toString()}`, request.url), 307);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

本番でコンテナの中で動かすときは、`request.url` のホストが外から見える名前にならないことがあります。
そのときは `Host` ヘッダー（と `X-Forwarded-Proto`）からリダイレクト先を組み立ててください。

アクセストークンが切れて、延長用のリフレッシュトークンだけが残っているときは通します。
延長は画面側で 1 か所にまとめます（次の session-guard）。

## ログインを保つ（@qaito/sdk/app-auth/session-guard）

ブラウザで使います。アクセストークンが切れても、リフレッシュトークンで裏で延長して続けます。
延長できないときだけログインへ戻します。

- 延長を、同じタブの中・別のタブどうしで重ねません（重ねると後の方が失敗するため）
- 401 を受けたら延長を試し、できたら 1 回だけ送り直します
- 通信が切れて確かめられないときは、ログインへ戻しません
- ログインへ戻す前に、書きかけの入力を退避できます

```ts
// src/lib/session-guard.ts
import { createSessionGuard, type StorageLike } from "@qaito/sdk/app-auth/session-guard";

function safeStorage(kind: "localStorage" | "sessionStorage"): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window[kind];
  } catch {
    return null;
  }
}

let guard: ReturnType<typeof createSessionGuard> | null = null;

export function getSessionGuard() {
  guard ??= createSessionGuard({
    endpoint: "/api/auth/session",
    lockKey: "my_app_session_lock",
    draftKey: "my_app_draft_after_session_expiry",
    expiredPath: "/api/auth/login",
    fetch: (input, init) => fetch(input, init),
    now: () => Date.now(),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    lockStorage: safeStorage("localStorage"),
    draftStorage: safeStorage("sessionStorage"),
    navigate: (url) => {
      window.location.href = url;
    },
    tabId: crypto.randomUUID(),
  });
  return guard;
}
```

```tsx
"use client";
import { useEffect } from "react";
import { getSessionGuard } from "@/lib/session-guard";

export function SessionKeeper() {
  useEffect(() => {
    const guard = getSessionGuard();
    void guard.ensureSession(); // 開いたときに確かめる（要れば延長）
    const timer = setInterval(() => void guard.ensureSession({ maxAgeMs: 60_000 }), 60_000);
    return () => clearInterval(timer);
  }, []);
  return null;
}
```

| 関数 | すること |
|---|---|
| `ensureSession({ maxAgeMs? })` | 確かめて、要れば延長します。`"ok"` / `"expired"` / `"unknown"` を返します |
| `fetchWithSession(input, init)` | `fetch` の包み。401 なら延長して 1 回だけ送り直します（body は文字列・FormData・Blob に限る） |
| `checkBeforeSend()` | 送信の前に確かめます。送ってよければ `true` |
| `handleUnauthorized()` | 401 を受けたあとに呼びます。延長できたら `true` |
| `setDraftSource(fn)` | ログインへ戻すときに退避する「今の入力」を返す関数を登録します |
| `goToLoginExpired()` | ログインへ戻します |
| `isRedirecting()` | 戻す途中か |

戻ってきたあと、退避した入力は `takeSavedDraft(sessionStorage, draftKey)` で 1 回だけ取り出せます。

## 連携アプリの確認用の応答（@qaito/sdk/verify）

組織が管理コンソールでアプリを登録するとき、Qaito はアプリの
`GET /.well-known/qaito-app?challenge=...` を呼んで、アプリが本当に動いていて
Qaito のログインにつながっていることを確かめます。

```ts
// src/app/.well-known/qaito-app/route.ts
import { qaitoAppManifest } from "@qaito/sdk/verify";

export const GET = qaitoAppManifest({
  name: "電話の受付",
  clientId: process.env.QAITO_CLIENT_ID!, // ログインに使っている OAuth クライアント ID
});
```

- `clientId` は公開してよい識別子です（秘密ではありません）
- **このパスだけは未ログインでも開けるようにしてください**（上の `proxy.ts` の `PUBLIC_PATHS`）。ほかのパスは止めたままにします。Qaito は「未ログインでは止まること」も確かめます

## 権限とトークンの扱い

- **権限はすべて Qaito のサーバーで決まります。** SDK から呼べても、ログインした人の権限の外のデータは返りません（`403` / `404`）。画面でボタンを隠すのは見た目のためで、守りではありません
- トークンは HttpOnly cookie に置きます。**画面（ブラウザの JavaScript）に出さない・ログに出さない・URL に載せない**でください
- API キー（`apiKey`）は秘密です。サーバーの環境変数か秘密の保管庫に置き、ブラウザに渡さないでください
- サインアウトは `/api/auth/logout` で行ってください。サーバー側でトークンを失効させ、同じ端末を次に使う人が前の人のまま入らないよう、ポータルのログインも消します

## 版の方針

- [セマンティック バージョニング](https://semver.org/lang/ja/) に従います
- 1.0 になるまで（`0.x` の間）は、`0.1 → 0.2` のような版で使い方が変わることがあります。`0.1.x` のような小さな版の中では、使い方を変えないようにします
- 変更の内容は、GitHub のリポジトリのタグ（版の一覧）で確かめてください

## 0.4.3 での変更

一緒に出す `@qaito/barrier-free-ui` は 0.1.9 のままです。

- **連絡帳の更新**: `messageToFamily`・`staffMemo` を直すとき、読んだときの文を `expectedMessageToFamily`・`expectedStaffMemo` で送ります。今の文と違えば保存されず、409 と今の文（`QaitoError.details.current`）が返ります。省くと「空だった」とみなします
- **連絡帳の作成**: 同じ人・日・事業所の連絡帳がもうあると、409（`DUPLICATE_RECORD`）が返ります
- **午前・午後の時間**: `dayservice.settings.get` / `save` を足しました
- **ドリンク・個別機能訓練・服薬の一覧**: 利用中止などの人も、出席か記録のある日は返ります。`onBoard`（掲示のボードに出す人か）と `clientStatus` を足しました。ドリンクの `totals` はその人たちも含み、掲示の分は `boardTotals` です

## 0.4.2 での変更

一緒に出す `@qaito/barrier-free-ui` は 0.1.9 のままです。

- **介護記録の削除**: 口腔ケアと口腔機能向上の両方がある記録では、1 回目の呼び出しで口腔ケアだけが外れ、応答が `{ removed: "oral_care", remaining: "oral_function" }` になります。行ごと消えたときは、今までどおり `null` です
- **連絡帳**: 処置（ご家族に見せる文・36 文字まで）の `treatmentNote` を足しました。送らなければ変わりません。`null` で消えます
- **連絡帳のデザイン**: `design` に `table` を足しました

## 0.4.1 での変更

一緒に出す `@qaito/barrier-free-ui` は 0.1.9 のままです。

- **担当外かどうかを付けて読む口**: `contracts.billing.getWithAccess`・`contracts.bankAccount.getWithAccess` を足しました。`access` が `out_of_scope` なら、担当の事業所に所属しない利用者なので見せていません
- **承認した書き込みの予約**: 応答の `status` から `no_turn` が無くなりました
- **計画の一覧**: `status` が `approved` でも `active` でも、確定の計画を全部返すようになりました

## 0.4.0 での変更

**そのままでは動かなくなる呼び方があります**（一緒に出す `@qaito/barrier-free-ui` は 0.1.9 です）。

- **訪問看護の 24時間対応の記録は「経過記録」になりました**: `nursing.oncallRecords` は `nursing.progressNotes` です。型の名前も `NursingProgressNote…` になりました
- **全国の事業所マスタから事業所を作る・紐づける口を無くしました**: `facility.master.import` / `link` と、`reference.eefulOverlays` がありません
- **通所介護のボードの設定の口を無くしました**: `dayservice.boardSettings` がありません。実績表の設定は `dayservice.recordSheets`、出す画面は `dayservice.navScreens` で読みます
- **請求の設定の応答の `designation_kind` の値が変わりました**: `standard` / `minashi` / `kyosei` / `kijun_gaito`（未設定は `null`）。直すのは `facility.services` です
- **事業所の指定サービスと設置の根拠**: `facility.services.*`・`facility.establishmentFilings.*`・`facility.setup` を足しました
- **制度の固定マスタ**: `reference.regulatoryServiceTypes.list()` ほか、加算・要件・工程・職種・資格・設置の根拠を読む口を足しました
- **障害福祉**: 受給者証の `disabilitySupport`、請求の `disabilityClaims`、個別支援計画の口を足しました
- **通所介護**: 実績表・工程の判定・加算の記録の口を足しました
- **Qaito Piazza の通話**: `message.huddle.*`・`message.huddleRings.list()` を足しました
- **自分のタブとショートカット**: `organization.appTabs`・`organization.shortcuts`、本人の設定事業所 `accessControl.myFacility` を足しました
- `@qaito/barrier-free-ui` 0.1.9: `AppShell` の上のバーが幅いっぱいになり、`SizeProvider` の既定が「小」になりました（くわしくは `@qaito/barrier-free-ui` の README）

## 0.3.13 での変更

今までの呼び方はそのまま動きます（`@qaito/barrier-free-ui` は 0.1.8 のままです）。

- **Qaito Piazza の受ける Webhook を管理できるようになりました**: `message.channels.webhooks.list(channelId)` / `message.channels.webhooks.create(channelId, data)`（発行した `url` は、作ったときの応答でだけ返ります）/ `message.webhooks.update(id, data)`（名前を変える・止める・再開する）ほか、URL の作り直しと削除の口を足しました
- **業務連絡の済んでいない数を読めるようになりました**: `directive.inbox.count()` を足しました
- **利用者に「利用を止めた日」を足しました**: 利用者の入力と出力に `status_since`（日付。未設定は `null`）を足しました

## 0.3.12 での変更

今までの呼び方はそのまま動きます（`@qaito/barrier-free-ui` は 0.1.8 のままです）。

- **利用票を計画書なしで作れるようになりました**: 月の予定を起こす元（`RiyohyoDraftSource`）に `blank`（行を起こさず月の頭だけ）を足しました。起こした月の出力に `carePlanId`（結んだケアプラン。無ければ `null`）を足しました。まとめて起こす口では `blank` は使えません
- **介護予防の利用者基本情報を今の台帳から出せるようになりました**: `yoboBasicInfos.livePdf(clientId)`（版を使わず、その日の台帳から組み立てた PDF）を足しました
- **利用者の情報に暮らしの欄を足しました**: `housing_environment` / `economic_status` / `current_life` / `daily_schedule`（時間・本人・介護者と家族の行）/ `community_relations` / `third_party_consent`（未設定は `null`）/ `third_party_consent_on`
- 相談受付の一覧を `clientId` で絞れるようになりました
- **居宅のモニタリングに短期目標ごとの評価を足しました**: 作る・直す入力と出力に `short_goal_evaluations`（行は `needId`・`goal`・`periodFrom`・`periodTo`・`practice`〔`practiced` / `partly` / `not_practiced`〕・`achievement`〔`achieved` / `partly` / `not_achieved`〕・`note`）を足しました

## 0.3.11 での変更

今までの呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.8 です）。

- **マイジョブ報告の投稿先を複数にできるようになりました**: 出勤の入力に `postFacilityIds`（報告の事業所のほかに投稿する、本人の所属の事業所の ID）、報告の出力に `postFacilities`（`id` と `name`）を足しました。省くと今までどおり報告の事業所だけに投稿します
- **送迎表の運転者に `photoVersion` を足しました**（職員の顔写真の版。職員を読む権限が無いときは `null`）
- `@qaito/barrier-free-ui` 0.1.8: `ToggleChips` の選択肢に `locked`（外せない札）を足しました。スマホの幅で、アプリの一覧を全画面で出すようにし、1 列の一覧では名前の左の印を出さないようにしました

## 0.3.10 での変更

今までの呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.7 です）。

- **Peer の画面の台帳を読む口を足しました**: `placeMember.listScreens`（`GET /place-member/screens`。本人が入れる画面の宣言）。`placeMember` の「見たか」の戻り値に `visible` を足しました
- **Qaito ドライブの録音を扱えるようになりました**: ファイルの種類に `audio`、ゴミ箱の一覧（`storage.trash.list`）に `kind` で絞る引数、録音の長さ `duration_sec`、文字起こしの口（`storage.files.transcript.request`・`get`・`delete`）を足しました
- **利用予定の週の反映の戻り値に `keptDays` を足しました**（反映しないで残した日と、その理由）
- `@qaito/barrier-free-ui` 0.1.7: `HeaderShell`（スマホの幅の上の段・`peerSlot`）・`PortalAccountMenu`（文字の大きさの行）・assistant-clearance・`app-topbar` の phone-only を足しました

## 0.3.9 での変更

今までの呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.6 です）。

- **Qaito Piazza の公開のチャンネルが「参加した人だけ」になりました**: `message.channels.addMember` で `userId` を省くと自分で参加・`removeMember` に自分の ID を渡すと抜けます。お気に入りの口 `message.channels.setFavorite` を足しました（参加しているチャンネルだけ。入っていないと 403 `NOT_JOINED`）
- **利用者の事業所の所属の口を足しました**: `client.clients.memberships`・`addMembership`・`endMembership`・`membershipSearch`・`facilityTabSources`・`withoutCareManager`
- **事業所で絞る引数を足しました**: アセスメントの各チェックリストの一覧・計画書の一覧（`care-plan`）・機能訓練の記録の一覧・顧客管理のタイムラインと推移に `facility_id`（`none` なら事業所の印の無い行だけ）。`assessment.evaluationFacilities.get`・`client.customer.clients.getActualTrend` を足しました
- **居宅の口を足しました**: `kyotakuPlan.monitoringBundle.get`（モニタリングの束）・`kyotakuPlan.clientPrint.pdf`（選んだ表を 1 本の PDF に）。計画書の第2表・週間の行の削除に `updatedAt`（違えば 409）を渡せます
- **パーソナル AI エージェント（Peer）の口を足しました**: `placeMember`（`me`・`ask`・`decideAsk`・操作モード `startScreenRun` ほか）・`organization.personalAgentSettings`・`accessControl.groups.personalAgent`
- 職員の個人の情報の口 `staff.private.get`・`upsert` を足しました
- `@qaito/barrier-free-ui` 0.1.6: 画面の骨格（`ListTemplate`・`DetailTemplate`・`HeaderShell`・`HeaderTabs`・`FolderTabs`・`RailNav`・`PeekPanel`・`ViewSwitch`）・`DateInput`・`FlagTab`・`SectionStack`・`FieldGrid`・AI の職員の部品（`Assistant` ほか）・権限の足りない入口（`GatedEntry`・`PermissionNeededDialog`）を足しました

## 0.3.8 での変更

今までの呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.5 のままです）。

- **スレッドの口を足しました**: `message.threads.list` に `includeReplies`（親と返信の頭を同梱）・`message.threads.markRead`（まとめて既読）
- **メンバーの連絡先のメールが任意になりました**: メンバーの `email` は `null` になることがあります。組織の管理者かを表す `is_admin` が付きました
- 権限を変える案の断りの理由に `pillars_retired` が足され、`no_console_left` はなくなりました

## 0.3.7 での変更

今までの呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.5 です）。

- **公式ライブラリを書く口を足しました**: `library.official.create`・`update`・`move`・`delete` と、トップページの `library.official.home.get`・`home.ensure`（書けるのは運営の組織の管理者だけ）
- **一時の置き場へ上げる URL を発行する口を足しました**: `storage.uploads.issueStaged`（上げたあとは `staged_id` を各モジュールの口へ渡します）
- **受付で出す担当者の口を足しました**: `reception.staff.list`（受付の権限だけで引けます・氏名とふりがなだけ）
- **訪問看護の医療保険の請求の口を足しました**: `claims.iryo`（明細の一覧・計算・確定・提出データの出力ほか）と、利用者向けの明細書 `claims.invoices.medicalStatementPdf`
- **医療保険の資格・限度額適用認定証・利用者の条件・ほかの事業所の利用状況の口を足しました**（利用者台帳）
- `@qaito/barrier-free-ui` 0.1.5: 右上の通知（`NoticeProvider`・`useNotify`）・カレンダーの骨組み（`CalendarLayout` ほか）・`ToggleChips`・`RecordGroup` を足しました

## 0.3.6 での変更

今までの呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.4 のままです）。

- **連絡帳出力の事業所の設定の口を足しました**: `dayservice.contactSheets.getSettings`（行が無い事業所は既定値）・`dayservice.contactSheets.saveSettings`（丸ごと保存）。連絡帳の応答に `settings` が付き、行は出席の人だけになりました
- **サービス提供票の PDF の口を足しました**: `claims.provision.formPdf`（明細書が無い月でも出せます）
- **マイジョブ報告の顔写真の口を足しました**: `jobReport.people.photoUrl`（60 秒の署名 URL）
- **Piazza の事業所の列の並びを保存する口を足しました**: `message.facilities.setOrder`。事業所の列（`MessageFacility`）に `colorIndex` と `serviceTypeCode` が付きました。チャンネルの `systemKey` に、組織の既定の 6 本の値が増えました
- 訪問看護計画書の Excel（`nursingPlan.plans.downloadForm`）の宛先に `client`（本人あて）を足しました

## 0.3.5 での変更

今までの呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.4 です）。

- **連携アプリのホスティングの名前空間 `hosting` を足しました**（Qaito Developer の面。scope は `hosting:read` / `hosting:write` / `hosting:delete`）: `hosting.permissionContext`、`hosting.projects`（一覧・1 件・slug で引く・作る・直す・消す・差・アプリのログ・データベース）、`hosting.runs`（一覧・始める・1 件・段のログ）、`hosting.env`（一覧・入れる・消す）、`hosting.linkedApp.check`、`hosting.github`（設定・候補）
- プロジェクトは、GitHub のリポジトリ 1 つと取るブランチ 1 つに結びます。リリースで出せるのは、取るブランチに入っている版です。戻せるのは、そのプロジェクトで前に出した版です
- **利用票の見出しの更新に `prevTankiNyushoDays` を足しました**（前月までの短期入所利用日数・省略できます）
- `@qaito/barrier-free-ui` 0.1.4: アイコン `SquareTerminal` を足しました

## 0.3.4 での変更

**そのままでは動かなくなる呼び方があります**（一緒に出す `@qaito/barrier-free-ui` は 0.1.3 です）。

- **チャンネルのお気に入りを無くしました**: `message.channels.favorite` / `unfavorite`、一覧の `favoriteOnly`、チャンネルの `isFavorite` がありません
- **新しい DM には事業所が要ります**: `message.channels.createDm` に `facilityId` を渡します。省くと、今ある組織共通の DM が返り、無ければ 403 `FACILITY_REQUIRED` です
- **メンバーの操作は Piazza の管理者だけです**: メンバーの一覧（DM の参加者を除く）・追加と削除・システムのメンバーの招待・非公開のチャンネルの作成と切り替えは、管理者でないと 403 `NOT_PIAZZA_ADMIN` です。自分で抜ける呼び方は 403 `SELF_LEAVE_REMOVED` です。公開チャンネルは置き場の全員が参加します
- **Piazza の事業所の口と引数を足しました**: `message.facilities.list`・`message.channels.placePreview` / `place`。一覧・未読のまとめ・通知・全件既読・名簿・スレッド・送信予約・リマインダー・添付・検索に、省略できる `facilityId` を足しました。チャンネルの作成に `facilityId`、`message.channels.createFacility` に `key`（`contact` / `job_report`・省くと `contact`）を足しました
- **名簿の口に `channelId` を足しました**: `message.directory.list` に `channelId` を渡すと、そのチャンネルで名指しのメンションになる人だけが返ります
- 応答に欄が増えました: チャンネルの `facilityId` / `facilityName` / `facilityKey`、`message.permissions.context` の `canWrite`
- **ライブラリの置き場のトップページの口を足しました**: `library.areaTop.get` / `ensure`
- ライブラリのフォルダとページの削除は、`library:write` で呼べます
- 型 `MessageFacility`・`MessageFacilityFilterQuery`・`MessageFacilityChannelKey`・`MessageChannelPlacePreview`・`MoveMessageChannelPlaceInput`・`MessageDirectoryQuery` を export しました
- **ほかの人のマイジョブ報告を消す口を無くしました**: `jobReport.reports.delete` と、`jobReport.permissionContext` の応答の `canDelete` がありません。scope の `job-report:delete` もありません。自分の報告は `jobReport.me.deleteReport` で消せます
- **報告 1 件の作業記録の口を足しました**: `jobReport.reports.activity(id)`（`job-report:read` を持つ人の名義で呼びます）
- **ご意見の画面の画像**: `feedback.items.screenshot(id)` を足しました。`feedback.submissions.submit` に省略できる `screenshotUploadId`（匿名では添えられません）、ご意見の応答に `hasScreenshot` を足しました
- **カレンダー**: 一覧の応答と型 `Calendar` に、持ち主の名前 `ownerName` を足しました
- `@qaito/barrier-free-ui` 0.1.3: 掲示板のテーマ `bf-theme-bulletin` を無くしました。`ProgressRowList` / `ProgressRow` / `ProgressRowNotice`、テーマ `bf-theme-workflow` と `bf-theme-eecall`、アイコン `DoorOpen` と `Workflow` を足しました。アプリのマスの名前は空白で折り返し、サイドバーの畳むボタンはブランドが無くても終わりの側に並びます

## 0.3.3 での変更

口と型を足しただけで、今の呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.2 のまま）。

- **マイジョブ報告の口を足しました**
  - 自分の分: `jobReport.me.today` / `startDraft` / `endDraft` / `activity` / `submitStart` / `submitEnd` / `listReports` / `getReport` / `deleteReport`
  - ほかの人の分: `jobReport.reports.list` / `get` / `delete`
  - 画面の出し分けの材料: `jobReport.permissionContext`
- **本人の作業のまとめの口を足しました**: `audit.me.activitySummary`
- **ランチャー**: `integration.launcher` の応答に `workflow_access` が増えました
- 型 `JobReport`・`JobReportMyToday`・`JobReportTodayState` を export しました

## 0.3.2 での変更

口と型を足し、いくつかの口に省略できる引数を足しました。今の呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.2 のまま）。

- **居宅介護の口を足しました**
  - 居宅のアセスメント: `assessment.kyotakuAssessments.*`（一覧・材料・作る・1 件・直す・複製・前のアセスメントから下書き・消す）
  - 居宅のホーム・支援経過・予防の計画: `careplan.home.get`・`careplan.clientProgressNotes.*`・`careplan.yoboPlans.*`（PDF を含む）・`careplan.yoboEvaluations.*`・`careplan.conferences.addToCalendar`
  - 利用票・提供票: `riyohyo.board`・`print`・`linkage`・`drafts.create` / `bulk`・`months.saveGrid`・`months.deliveries.*`・`months.actuals.import`・`months.analyzeReturnedSheet`・`months.computeBeppyo`・`serviceOffices.searchNational` / `importNational`
  - 請求: `claims.kyufu.houkatsuItaku`・`claims.provision.*`（連携の CSV の取込・実績の CSV の出力）・`claims.teigen.*`（加算の表・様式第七の状態・逓減の自動の割り当て・加算の確定）
  - 利用者: `client.clients.mine`（自分の担当）・`insurance.addressExceptionRegistrations.*`（住所地特例）・`insurance.burdenLimitCertificates.*`（負担限度額認定証）
- **ケアプランデータ連携**: `careplanLink.export` / `import` が使えるようになりました（前は将来の予約で 501）。`exportYobo`・`sets.download`・`receivedPlans.import` / `pending`・`actuals.pending` / `linkGroup` を足しました。結び付け待ちの一覧は `upplan.pending` から `receivedPlans.pending` に名前が替わりました（この口は前の版では準備中で、呼べませんでした）
- **省略できる引数を足しました**: `claims.dashboard.returnAssessRate(params?)`（`facilityId` で事業所を 1 つに）・`monitoring.monitorings.missingCount(yearMonth, params?)`（`client_ids` で担当の利用者だけ）
- **臨床情報**: `clinicalRecord.nursingProgress.listPrevious`（事業所 × 日の前回の看護経過）を足しました
- **社内メッセージ**: `message.channels.systemMembers.list` / `add` / `remove` と `message.systemMembers.list` を足しました
- **来社受付**: `reception.notifications.list` を足しました。通知先に Qaito Piazza のチャンネルを選べます
- 型 `AddressExceptionRegistration`・`BurdenLimitCertificate`（と作る・直すときの入力の型）、`MessageChannelSystemMember`・`MessageInvitableSystemMember` を export しました

## 0.3.1 での変更

口と型を足しただけで、今の呼び方はそのまま動きます（一緒に出す `@qaito/barrier-free-ui` は 0.1.2 のまま）。

- **来社受付の口を足しました**: `reception.logs.*`（来社記録の一覧・1 件・受け付ける・消す）、`reception.notifyTargets.*`（事業所の通知先の一覧・足す・直す・消す・テスト送信）、`reception.permissionContext`
- **権限を読む口と、権限の変更の案の口を足しました**
  - 読む: `accessControl.members.access`（実効のアクセス）・`accessControl.groups.list` / `get`・`accessControl.permissionSets.list` / `get` / `availableScopes`
  - 案: `accessControl.changePlans.create` / `list` / `get` / `apply`（`apply` で反映できるのは権限を下げるだけの案。上げる案は 403 と承認の URL を返し、管理コンソールで承認します）
- **ライブラリ**: フォルダの直下の一覧 `library.nodes.children` を足しました。`library.nodes.assets.url` に省略できる `params`（`view=inline` で添付の PDF のプレビュー用）を足しました
- **職員**: `staff.list` に事業所で絞る `facility_id` を足しました
- **認証**: `QaitoOAuth.refreshTokenWithOutcome()` と型 `RefreshOutcome` を足しました。延長できない理由を「資格が無効（`invalid`）」と「確かめられない（`unavailable`・通信の失敗や 502 など）」に分けて返します。`refreshToken()` は今までどおり真偽を返します
- 型 `LauncherView`・`LauncherExternalApp` と、来社受付の型（`ReceptionLog` ほか）を export しました

## 0.3.0 での変更

互換のない変更を含みます（一緒に出す `@qaito/barrier-free-ui` は 0.1.2）。

- **外部共有（ライブラリのページ）の期限をなくしました。** 共有は取り消すまで有効です。
  - `library.nodes.share.create(id)` と `library.nodes.share.update(id)` は本文を送りません（`expiresInDays` の入力はなくなりました）
  - 作った・更新した応答と、`publication.links.list` の各リンクから `expiresAt` を消しました
- **計画書の作成・更新の入力の型を、API の形（camelCase）にそろえました。** 通所介護計画書・個別機能訓練計画書は、担当の居宅とケアマネを
  `careOfficeId`・`careManagerId` で渡せます（省けば利用者の今の担当）
- **通所介護の口を足しました**（足しただけで、今の呼び方はそのまま動きます）
  - 自費購入: `dayserviceDaily.selfPay.*`（品目・一覧・足す・直す・取り消す）。請求書への再取り込みは `claims.invoices.syncSelfPayPurchases`、ずれの数は `claims.invoices.selfPayPurchaseNotice`
  - 個別機能訓練: `dayserviceDaily.exerciseBoard.*`（運動メニュー・割り当て・チェック・まとめて付ける）
  - まとめて付ける: `carerecord.dailyChecks.bulkSet`・`dayserviceDaily.statusRecords.bulkSetFlags`
  - 送迎: 送迎の向き `transportPlan.settings.setDirections`、送迎表から送迎のチェックを合わせる `transportLog.logs.recordDayLegsFromSheet`
  - 利用者 × 工程の「やらない」: `dayserviceDaily.processSettings.*`（一覧・置き換え）
- **応答の型に欄が増えました。** 週間予定の確定の結果（`keptRecorded`・`unrecorded`・notes の `closed`）、週の表示（`closedDates`）、
  送迎表の利用者（`absent`）、送迎の記録（`origin`）、送迎設定（`transport_directions`）ほか。知らない欄を無視していれば、そのまま動きます
- `@qaito/barrier-free-ui` 0.1.2: 権限が無い操作を灰色と理由で見せる `GatedHint` を足しました。`KanaRowFilter`・`NoticeBar`・`UserPhoto`・`FlowTree` などを直しました

## 0.2.0 での変更

互換のない変更を含みます。

- **ライブラリ（`library`）を作り直しました。** スペース・共有・下書き・公開・slug の口はなくなり、置き場（組織 / 事業所 / 個人）のフォルダとページになりました。
  - 置き場の木は `library.tree.get({ area, facilityId })`、フォルダ・ページは `library.nodes.*`、検索は `library.search`、複製は `library.copy`（公式からの複製もこの口）です
  - 公開 / 非公開は `library.nodes.visibility.*`、非公開の見せる人は `library.nodes.names.*` です
  - 本文の保存は `library.nodes.saveBody`（保存したらすぐ反映。`baseVersionNo` が必須）です
  - 画像はページごとに `library.nodes.assets.*`、公式は `library.official.tree` / `library.official.get` です
  - 組織の置き場に書けるのは、管理者だけです（ほかの人には、書き込みの口がエラーを返します）
- **メンバーの事業所の所属が必須になりました。** `accessControl.members.list` の各メンバーに、所属の事業所が無いか（`facility_missing`）と候補の事業所（`facility_candidate`）が付きます。`{ without_facility: true }` を渡すと、所属の無い人だけを返します（足しただけで、今の呼び方はそのまま動きます）。

## ライセンス

MIT
