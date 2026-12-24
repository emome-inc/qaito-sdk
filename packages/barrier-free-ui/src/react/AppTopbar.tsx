"use client";

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

export type Crumb = {
  label: ReactNode;
  href?: string;
  /** マウスを乗せたときの全文。省くと `label`（文字のとき） */
  title?: string;
  /** 押したとき（`href` のあるクラムだけ）。画面の中で済ませるなら preventDefault する */
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
};

/**
 * トップバー/サイドバー左のブランド表示（ロゴ＋アプリ名）。
 *
 * ロゴ画像はパッケージにバンドルしない（呼び出し側＝アプリが `logo` に渡す）。
 * `AppTopbar` / `AppShell` / `Sidebar` の `brand` に、この部品を渡す:
 *   <TopbarBrand logo={<img src="/logo-ful.png" alt="Qaito" />} appName="通所介護" />
 *
 * ロゴの高さ・アプリ名の字送りは bf-* トークンでスケール連動する（app-topbar.css .bf-brand*）。
 * クリックでの遷移先は brand を包む側（brandHref）が持つ。
 */
export function TopbarBrand({ logo, appName }: { logo: ReactNode; appName?: ReactNode }) {
  return (
    <span className="bf-brand">
      <span className="bf-brand__logo">{logo}</span>
      {appName ? <span className="bf-brand__app">{appName}</span> : null}
    </span>
  );
}

export function Breadcrumb({ items }: { items: Crumb[] }) {
  const lastIdx = items.length - 1;
  const sep = (
    <span className="bf-breadcrumb__sep" aria-hidden="true">›</span>
  );
  return (
    <nav className="bf-breadcrumb" aria-label="現在地">
      {items.map((c, i) => {
        const last = i === lastIdx;
        const title = c.title ?? (typeof c.label === "string" ? c.label : undefined);
        return (
          <span
            key={i}
            className={`bf-breadcrumb__crumb${last ? " bf-breadcrumb__crumb--current" : ""}`}
          >
            {c.href && !last ? (
              <a className="bf-breadcrumb__item" href={c.href} title={title} onClick={c.onClick}>
                {c.label}
              </a>
            ) : (
              <span
                className="bf-breadcrumb__item"
                aria-current={last ? "page" : undefined}
                title={title}
              >
                {c.label}
              </span>
            )}
            {!last && sep}
          </span>
        );
      })}
    </nav>
  );
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

export function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(id);
  }, []);
  if (!now) return <span className="bf-clock" aria-hidden="true" />;
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return (
    <span className="bf-clock">
      <span className="bf-clock__time">{hh}:{mm}</span>
      <span className="bf-clock__date">
        {now.getMonth() + 1}月{now.getDate()}日({WEEKDAYS[now.getDay()]})
      </span>
    </span>
  );
}

export function AppTopbar({
  brand,
  brandHref = "#",
  brandTitle,
  breadcrumb,
  crumbs,
  menu,
  className,
  children,
}: {
  brand: ReactNode;
  brandHref?: string;
  /** ロゴにマウスを乗せたときの行き先（「ポータルへ」など） */
  brandTitle?: string;
  breadcrumb?: Crumb[];
  /** `breadcrumb` の代わりに置く現在地（幅で出し分けるなど、`Breadcrumb` を自分で組むとき） */
  crumbs?: ReactNode;
  /** 狭い幅でサイドバーを開く ≡。右端に置く */
  menu?: ReactNode;
  className?: string;
  /** 右側のアクション（SizeToggle / サインアウト等） */
  children?: ReactNode;
}) {
  return (
    <header className={className ? `bf-topbar ${className}` : "bf-topbar"}>
      <a className="bf-topbar__brand" href={brandHref} title={brandTitle}>{brand}</a>
      {breadcrumb && breadcrumb.length > 0 && <Breadcrumb items={breadcrumb} />}
      {crumbs}
      <div className="bf-topbar__right">
        {children}
        {menu}
      </div>
    </header>
  );
}
