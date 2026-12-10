"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { MenuButton, type MenuButtonItem } from "./MenuButton";
import type { SidebarItem, SidebarSection } from "./Sidebar";

export type HeaderTabLink = { id: string; label: ReactNode; href: string; active?: boolean };

/** 単独のタブ（href）か、まとまりのタブ（items） */
export type HeaderTab = {
  id: string;
  label: ReactNode;
  href?: string;
  active?: boolean;
  items?: readonly HeaderTabLink[];
};

export type HeaderTabsLinkProps = {
  href: string;
  className: string;
  children: ReactNode;
  "aria-current"?: "page";
};

export type HeaderTabsProps = {
  tabs: readonly HeaderTab[];
  /** 読み上げ名（例「アプリの項目」） */
  label: string;
  /** 入りきらない分をまとめるタブの文字 */
  moreLabel?: string;
  /** リンクのレンダラ差し替え（Next.js の <Link> 等）。既定は <a> */
  renderLink?: (props: HeaderTabsLinkProps) => ReactNode;
  /** メニューの中の項目を押したときの移り方（Next.js の router.push 等）。既定は location.assign */
  navigate?: (href: string) => void;
  /**
   * まとまりのタブを押したとき。`menu`（既定）= 中の項目のメニューを開く / `first` = まとまりの先頭の項目へ移る
   * （中の項目は簡易サイドバー = RailNav で選ぶ形）
   */
  groupMode?: "menu" | "first";
};

/** 子を持つ項目は子を並べる（1 段に開く）。行き先の無い項目は落とす */
function leaves(items: readonly SidebarItem[]): HeaderTabLink[] {
  return items.flatMap((it) =>
    it.children?.length ? leaves(it.children) : it.href ? [{ id: it.id, label: it.label, href: it.href, active: it.active }] : [],
  );
}

/** `AppShell` のナビ（見出しの無い節 = 単独のタブ・見出しのある節 = まとまりのタブ）からタブを作る */
export function headerTabsFromSections(nav: readonly SidebarSection[]): HeaderTab[] {
  return nav.flatMap((s, si): HeaderTab[] =>
    s.label
      ? [{ id: s.id ?? `section-${si}`, label: s.label, active: s.active, items: leaves(s.items) }]
      : leaves(s.items).map((it) => ({ ...it })),
  );
}

const isActive = (t: HeaderTab) => !!t.active || !!t.items?.some((i) => i.active);

function ChevronDown() {
  return (
    <svg className="bf-headertabs__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function HeaderTabs({ tabs, label, moreLabel = "その他", renderLink, navigate, groupMode = "menu" }: HeaderTabsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  /** 並べるタブの数（残りは「その他」）。null = まだ測っていない（全部並べる） */
  const [fit, setFit] = useState<number | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const ruler = measureRef.current;
    if (!root || !ruler) return;
    const measure = () => {
      const cells = Array.from(ruler.children) as HTMLElement[];
      const widths = cells.slice(0, -1).map((c) => c.offsetWidth);
      const more = cells[cells.length - 1]?.offsetWidth ?? 0;
      const cs = getComputedStyle(root);
      const avail = root.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const total = widths.reduce((a, b) => a + b, 0);
      if (total <= avail + 1) {
        setFit(widths.length);
        return;
      }
      let used = more;
      let n = 0;
      while (n < widths.length && used + widths[n] <= avail + 1) used += widths[n++];
      setFit(n);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(ruler);
    return () => ro.disconnect();
  }, [tabs.length]);

  const go = (href: string) => (navigate ? navigate(href) : window.location.assign(href));
  const link = (p: HeaderTabsLinkProps) =>
    renderLink ? (
      renderLink(p)
    ) : (
      <a href={p.href} className={p.className} aria-current={p["aria-current"]}>
        {p.children}
      </a>
    );
  const tabClass = (active: boolean) => `bf-tabs__tab bf-headertabs__tab${active ? " bf-headertabs__tab--active" : ""}`;
  const itemOf = (it: HeaderTabLink, prefix?: ReactNode, sep = false): MenuButtonItem => ({
    label: prefix ? (
      <span className="bf-headertabs__menu-label">
        <span className="bf-headertabs__menu-group">{prefix}</span>
        {it.label}
      </span>
    ) : (
      it.label
    ),
    current: !!it.active,
    separatorBefore: sep,
    onClick: () => go(it.href),
  });

  const shown = fit === null ? tabs : tabs.slice(0, fit);
  const rest = fit === null ? [] : tabs.slice(fit);
  const restItems: MenuButtonItem[] = rest.flatMap((t, ti) =>
    t.items
      ? t.items.map((it, i) => itemOf(it, t.label, ti > 0 && i === 0))
      : t.href
        ? [itemOf({ id: t.id, label: t.label, href: t.href, active: t.active }, undefined, false)]
        : [],
  );

  const renderTab = (t: HeaderTab) => {
    const active = isActive(t);
    if (t.items && groupMode === "first") {
      const first = t.items[0];
      if (!first) return null;
      return link({ href: first.href, className: tabClass(active), children: t.label });
    }
    if (t.items) {
      return (
        <MenuButton
          label={
            <>
              {t.label}
              <ChevronDown />
            </>
          }
          menuAriaLabel={typeof t.label === "string" ? t.label : undefined}
          variant="ghost"
          buttonClassName={tabClass(active)}
          items={t.items.map((it) => itemOf(it))}
        />
      );
    }
    return link({ href: t.href ?? "#", className: tabClass(false), "aria-current": t.active ? "page" : undefined, children: t.label });
  };

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const list = Array.from(rootRef.current?.querySelectorAll<HTMLElement>(".bf-headertabs__list .bf-headertabs__tab") ?? []);
    const at = list.findIndex((el) => el === document.activeElement);
    if (at < 0) return;
    e.preventDefault();
    const next = e.key === "ArrowRight" ? (at + 1) % list.length : (at - 1 + list.length) % list.length;
    list[next]?.focus();
  }

  return (
    <div className="bf-headertabs" ref={rootRef}>
      <nav className="bf-headertabs__list" aria-label={label} onKeyDown={onKey}>
        {shown.map((t) => (
          <span key={t.id} className="bf-headertabs__cell">
            {renderTab(t)}
          </span>
        ))}
        {restItems.length > 0 && (
          <span className="bf-headertabs__cell">
            <MenuButton
              label={
                <>
                  {moreLabel}
                  <ChevronDown />
                </>
              }
              menuAriaLabel={moreLabel}
              variant="ghost"
              align="end"
              buttonClassName={tabClass(rest.some(isActive))}
              items={restItems}
            />
          </span>
        )}
      </nav>
      {}
      <div
        className="bf-headertabs__ruler"
        ref={measureRef}
        aria-hidden="true"
        inert
        style={{ position: "absolute", insetInlineStart: 0, insetBlockStart: 0, height: 0, overflow: "hidden", visibility: "hidden", pointerEvents: "none", display: "flex", whiteSpace: "nowrap" }}
      >
        {tabs.map((t) => (
          <span key={t.id} className="bf-tabs__tab bf-headertabs__tab">
            {t.label}
            {t.items && groupMode === "menu" ? <ChevronDown /> : null}
          </span>
        ))}
        <span className="bf-tabs__tab bf-headertabs__tab">
          {moreLabel}
          <ChevronDown />
        </span>
      </div>
    </div>
  );
}
