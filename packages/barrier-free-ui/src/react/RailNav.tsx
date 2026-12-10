"use client";

import { Fragment, type KeyboardEvent, type ReactNode } from "react";
import type { SidebarItem, SidebarSection } from "./Sidebar";

export type RailNavItem = {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  href: string;
  active?: boolean;
  /** この項目の前に薄い罫を引いて、前の項目と分ける（まとまりの切れ目） */
  separatorBefore?: boolean;
};

function leaves(items: readonly SidebarItem[]): SidebarItem[] {
  return items.flatMap((it) => (it.children?.length ? leaves(it.children) : it.href ? [it] : []));
}

export function railItemsFromSections(nav: readonly SidebarSection[]): RailNavItem[] {
  return nav.flatMap((s, si): RailNavItem[] => {
    const items = leaves(s.items);
    if (!s.label) return items.map((it) => ({ id: it.id, label: it.label, icon: it.icon, href: it.href!, active: it.active }));
    const first = items.find((it) => !/^[a-z][a-z0-9+.-]*:\/\//i.test(it.href!));
    if (!first) return [];
    return [{ id: s.id ?? `section-${si}`, label: s.label, icon: s.icon, href: first.href!, active: !!s.active || items.some((it) => it.active) }];
  });
}

export type RailNavLinkProps = {
  href: string;
  className: string;
  children: ReactNode;
  "aria-current"?: "page";
};

export type RailNavProps = {
  items: readonly RailNavItem[];
  /** 読み上げ名（例「事業所の項目」「利用者の区画」） */
  label: string;
  renderLink?: (props: RailNavLinkProps) => ReactNode;
};

/** 「・」の後ろを折り返してよい所にする（「給付管理・請求」が帯の幅で「給付管理・請 / 求」と切れないように） */
function breakable(label: ReactNode): ReactNode {
  if (typeof label !== "string" || !label.includes("・")) return label;
  const parts = label.split("・");
  return parts.map((p, i) => (
    <Fragment key={i}>
      {p}
      {i < parts.length - 1 ? (
        <>
          ・<wbr />
        </>
      ) : null}
    </Fragment>
  ));
}

export function RailNav({ items, label, renderLink }: RailNavProps) {
  const link = (p: RailNavLinkProps) =>
    renderLink ? (
      renderLink(p)
    ) : (
      <a href={p.href} className={p.className} aria-current={p["aria-current"]}>
        {p.children}
      </a>
    );

  function onKey(e: KeyboardEvent<HTMLElement>) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const list = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(".bf-railnav__item"));
    const at = list.findIndex((el) => el === document.activeElement);
    if (at < 0) return;
    e.preventDefault();
    list[e.key === "ArrowDown" ? (at + 1) % list.length : (at - 1 + list.length) % list.length]?.focus();
  }

  return (
    <nav className="bf-railnav" aria-label={label} onKeyDown={onKey}>
      {items.map((it) => (
        <span key={it.id} className="bf-railnav__cell" data-separator={it.separatorBefore ? "" : undefined}>
          {link({
            href: it.href,
            className: `bf-railnav__item${it.active ? " bf-railnav__item--active" : ""}`,
            "aria-current": it.active ? "page" : undefined,
            children: (
              <>
                {it.icon ? (
                  <span className="bf-railnav__icon" aria-hidden="true">
                    {it.icon}
                  </span>
                ) : null}
                <span className="bf-railnav__label">{breakable(it.label)}</span>
              </>
            ),
          })}
        </span>
      ))}
    </nav>
  );
}
