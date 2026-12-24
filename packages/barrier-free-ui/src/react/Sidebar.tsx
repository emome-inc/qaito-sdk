"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronsLeft, ChevronsRight, Pin } from "lucide-react";
import { pinKeyOf } from "./pinned-tabs";

export type SidebarItem = {
  id: string;
  label: ReactNode;
  /** 項目の絵。出るのは、見出しの無い並び（ホームなど）・畳んだ帯・ドライブの形だけ */
  icon?: ReactNode;
  href?: string;
  active?: boolean;
  badge?: ReactNode;
  onClick?: () => void;
  children?: SidebarItem[];
  defaultOpen?: boolean;
  collapsible?: boolean;
  hint?: ReactNode;
  /** タブに足したときの鍵（AppShell の pins）。省くと行き先のパス */
  pinKey?: string;
};

/** 項目をタブに足す・外すボタン（AppShell の pins が渡す） */
export type SidebarPins = {
  has: (key: string) => boolean;
  toggle: (key: string) => void;
  /** もう足せない（上限） */
  full: boolean;
  fullText: string;
};

export type SidebarSection = {
  id?: string;
  label?: ReactNode;
  /** 見出しの絵。左端の列に出る */
  icon?: ReactNode;
  /** 見出し自体の行き先（柱ランディング等）。あると見出しがリンクになる */
  href?: string;
  /** 見出しが現在地か */
  active?: boolean;
  items: SidebarItem[];
  subsections?: SidebarSubsection[];
  /** 人がまだ開け閉めしていないときに開いておくか（既定 true） */
  defaultOpen?: boolean;
  /** false なら、中の項目をタブに足せない（ページの目次など、そのページだけの項目） */
  pinnable?: boolean;
};

/** グループの中の小さな見出しと、その下の項目 */
export type SidebarSubsection = {
  id?: string;
  label: ReactNode;
  /** 小見出しの絵。外の見出しの字の頭に出る（畳んだ帯では出ない） */
  icon?: ReactNode;
  items: SidebarItem[];
};

export type SidebarProps = {
  sections: SidebarSection[];
  brand?: ReactNode;
  brandHref?: string;
  footer?: ReactNode;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  /** 指定すると折りたたみ/展開状態を localStorage に永続化 */
  persistKey?: string;
  /** 項目にピンのボタン（タブに足す・外す）を出す */
  pins?: SidebarPins;
  ariaLabel?: string;
  variant?: "default" | "drive";
  /** リンクのレンダラ差し替え（Next.js の <Link> 等を使いたい場合）。既定は <a> */
  renderLink?: (props: { href: string; className: string; children: ReactNode; title?: string; "aria-current"?: "page"; "aria-describedby"?: string }) => ReactNode;
};

/** 項目か、その子のどれかが今の画面か */
function hasActive(items: readonly SidebarItem[]): boolean {
  return items.some((i) => i.active === true || (i.children ? hasActive(i.children) : false));
}

/** グループの項目（中の見出しの下も）が今の画面か */
function sectionHasActive(section: SidebarSection): boolean {
  return hasActive(section.items) || (section.subsections ?? []).some((sub) => hasActive(sub.items));
}

function titleOf(label: ReactNode): string | undefined {
  return typeof label === "string" ? label : undefined;
}

/** レール幅（アイコンだけの幅）でアイコンを持たない項目に出す 1 文字。空欄の行を作らないため。 */
function initialOf(label: ReactNode): string | undefined {
  const t = titleOf(label);
  return t ? Array.from(t.trim())[0] : undefined;
}

export function Sidebar({
  sections,
  brand,
  brandHref = "#",
  footer,
  collapsible = true,
  defaultCollapsed = false,
  persistKey,
  pins,
  ariaLabel = "サイドバーナビ",
  variant = "default",
  renderLink,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  /** 人が押したグループ（キー → 閉じたか）。無いキーは既定に従う。persistKey があれば `{persistKey}:sections` に覚える */
  const [shut, setShut] = useState<Record<string, boolean>>({});
  /** この表示の中で押したグループ（今の画面のグループでも、押したら覚えた向きに従う） */
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  /** グループ・中の見出しの DOM の id の頭（見出しは日本語なので名前から作らない。1 ページに 2 つ置いても重ならない） */
  const uid = useId().replace(/[^\w-]+/g, "");

  useEffect(() => {
    if (!persistKey) return;
    try {
      const c = window.localStorage.getItem(`${persistKey}:collapsed`);
      if (c != null) setCollapsed(c === "1");
      const o = window.localStorage.getItem(`${persistKey}:open`);
      if (o) setOpen(JSON.parse(o) as Record<string, boolean>);
      const s = window.localStorage.getItem(`${persistKey}:sections`);
      if (s) setShut(JSON.parse(s) as Record<string, boolean>);
    } catch {
    }
  }, [persistKey]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      if (persistKey) {
        try { window.localStorage.setItem(`${persistKey}:collapsed`, next ? "1" : "0"); } catch { }
      }
      return next;
    });
  }

  /** 開く（閉じない）。drive の名前を押してその場所へ行くときに、中も見せる */
  function openItem(id: string) {
    setOpen((prev) => {
      if (prev[id] === true) return prev;
      const next = { ...prev, [id]: true };
      if (persistKey) {
        try { window.localStorage.setItem(`${persistKey}:open`, JSON.stringify(next)); } catch { }
      }
      return next;
    });
  }

  function toggleOpen(id: string, fallback: boolean) {
    setOpen((prev) => {
      const cur = prev[id] ?? fallback;
      const next = { ...prev, [id]: !cur };
      if (persistKey) {
        try { window.localStorage.setItem(`${persistKey}:open`, JSON.stringify(next)); } catch { }
      }
      return next;
    });
  }

  function toggleSection(key: string, isOpen: boolean) {
    setTouched((prev) => ({ ...prev, [key]: true }));
    setShut((prev) => {
      const next = { ...prev, [key]: isOpen };
      if (persistKey) {
        try { window.localStorage.setItem(`${persistKey}:sections`, JSON.stringify(next)); } catch { }
      }
      return next;
    });
  }

  /** hint 吹き出しの安定 id（item.id から決定的に導出 — useId 不要） */
  function hintIdOf(item: SidebarItem): string | undefined {
    return item.hint != null && item.hint !== "" ? `bf-sbhint-${item.id.replace(/[^\w-]+/g, "-")}` : undefined;
  }

  function renderItemLink(item: SidebarItem, className: string, children: ReactNode) {
    const ariaCurrent = item.active ? ("page" as const) : undefined;
    const describedBy = hintIdOf(item);
    if (item.href && renderLink) {
      return renderLink({ href: item.href, className, children, title: collapsed ? titleOf(item.label) : undefined, "aria-current": ariaCurrent, "aria-describedby": describedBy });
    }
    if (item.href) {
      return (
        <a href={item.href} className={className} title={collapsed ? titleOf(item.label) : undefined} aria-current={ariaCurrent} aria-describedby={describedBy}>
          {children}
        </a>
      );
    }
    return (
      <button type="button" className={className} onClick={item.onClick} title={collapsed ? titleOf(item.label) : undefined} aria-current={ariaCurrent} aria-describedby={describedBy}>
        {children}
      </button>
    );
  }

  function itemInner(item: SidebarItem, isChild = false) {
    return (
      <>
        {item.icon && <span className="bf-sidebar__icon" aria-hidden="true">{item.icon}</span>}
        {!item.icon && (
          <span className="bf-sidebar__icon" aria-hidden="true" data-initial={initialOf(item.label)} />
        )}
        <span className="bf-sidebar__label">{item.label}</span>
        {item.badge != null && <span className="bf-sidebar__badge">{item.badge}</span>}
        {item.hint != null && item.hint !== "" && (
          <span className="bf-hoverhint__bubble" role="tooltip" id={hintIdOf(item)}>
            {item.hint}
          </span>
        )}
      </>
    );
  }

  /** 見出し行（アイコン + ラベル）。href があればリンクになる。 */
  function renderSectionHead(section: SidebarSection) {
    const inner = (
      <>
        <span className="bf-sidebar__section-icon" aria-hidden="true">{section.icon}</span>
        <span className="bf-sidebar__label">{section.label}</span>
      </>
    );
    const className = `bf-sidebar__section-label${section.active ? " bf-sidebar__section-label--active" : ""}`;
    if (section.href && renderLink) {
      return renderLink({ href: section.href, className, children: inner, "aria-current": section.active ? "page" : undefined });
    }
    if (section.href) {
      return (
        <a href={section.href} className={className} aria-current={section.active ? "page" : undefined}>
          {inner}
        </a>
      );
    }
    return <div className={className}>{inner}</div>;
  }

  /** 開閉の三角（畳んでいるときは下向き、開いたら上向き） */
  function chevron(isOpen: boolean) {
    return (
      <span className={`bf-sidebar__chevron${isOpen ? " bf-sidebar__chevron--open" : ""}`} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </span>
    );
  }

  /**
   * 1 項目と、その子を描く（子は何段でも）。`depth` は 0 = 項目・1 = 子・2 以上 = 子の子。
   * 0 と 1 の形は入れ子を足す前と同じ（クラス・要素とも）。2 段目より下だけ段ごとの字下げのクラスを足す。
   */
  function renderNode(item: SidebarItem, depth: number, pinnable = true): ReactNode {
    const hasChildren = !!item.children?.length;
    const level = depth === 0 ? "bf-sidebar__item" : `bf-sidebar__item bf-sidebar__child${depth > 1 ? ` bf-sidebar__depth-${Math.min(depth, 6)}` : ""}`;
    const className = `${level}${item.active ? " bf-sidebar__item--active" : ""}`;
    const kids = (open: boolean) =>
      hasChildren && open && !collapsed ? (
        <div className="bf-sidebar__children">{item.children!.map((child) => renderNode(child, depth + 1, pinnable))}</div>
      ) : null;
    const pinKey = pins && pinnable && item.href ? pinKeyOf(item) : undefined;
    if (pins && pinKey && !hasChildren) {
      const pinned = pins.has(pinKey);
      const blocked = !pinned && pins.full;
      return (
        <div key={item.id} className="bf-sidebar__pinrow" data-pin-key={pinKey}>
          {renderItemLink(item, className, itemInner(item, depth > 0))}
          <button
            type="button"
            className="bf-sidebar__pin"
            data-current={item.active || undefined}
            tabIndex={item.active ? 0 : -1}
            aria-pressed={pinned}
            aria-disabled={blocked || undefined}
            aria-label={`${titleOf(item.label) ?? "この画面"}をタブに並べる`}
            title={blocked ? pins.fullText : pinned ? "タブから外す" : "タブに足す"}
            onClick={() => pins.toggle(pinKey)}
          >
            <Pin aria-hidden="true" />
          </button>
        </div>
      );
    }
    if (!hasChildren || item.collapsible === false) {
      return (
        <div key={item.id}>
          {renderItemLink(item, className, itemInner(item, depth > 0))}
          {kids(true)}
        </div>
      );
    }
    const isOpen = open[item.id] ?? item.defaultOpen ?? true;
    if (item.href) {
      const name = titleOf(item.label);
      return (
        <div key={item.id}>
          <div className="bf-sidebar__row">
            {renderItemLink(item, className, itemInner(item, depth > 0))}
            {!collapsed && (
              <button
                type="button"
                className="bf-sidebar__expander"
                onClick={() => toggleOpen(item.id, item.defaultOpen ?? true)}
                aria-expanded={isOpen}
                aria-label={name ? `${name}を${isOpen ? "閉じる" : "開く"}` : isOpen ? "閉じる" : "開く"}
              >
                {chevron(isOpen)}
              </button>
            )}
          </div>
          {kids(isOpen)}
        </div>
      );
    }
    return (
      <div key={item.id}>
        <button
          type="button"
          className={className}
          onClick={() => toggleOpen(item.id, item.defaultOpen ?? true)}
          aria-expanded={isOpen}
          title={collapsed ? titleOf(item.label) : undefined}
        >
          {itemInner(item, depth > 0)}
          {chevron(isOpen)}
        </button>
        {kids(isOpen)}
      </div>
    );
  }

  /**
   * `variant="drive"` の 1 項目と、その子。行（`bf-sidebar__row`）ごとに左の枠（開閉の三角か、頭をそろえる空き）を持ち、
   * 段・選んでいる・ホバーの見た目は行が持つ。名前はリンク（href があれば）・三角は開閉のボタン。
   */
  function renderDriveNode(item: SidebarItem, depth: number): ReactNode {
    const hasChildren = !!item.children?.length;
    const expandable = hasChildren && item.collapsible !== false;
    const isOpen = expandable ? (open[item.id] ?? item.defaultOpen ?? true) : true;
    const name = titleOf(item.label);
    const toggle = () => toggleOpen(item.id, item.defaultOpen ?? true);
    const rowClass = `bf-sidebar__row bf-sidebar__depth-${Math.min(depth, 6)}${item.active ? " bf-sidebar__row--active" : ""}`;
    const itemClass = `bf-sidebar__item${item.active ? " bf-sidebar__item--active" : ""}`;
    return (
      <div key={item.id}>
        <div className={rowClass}>
          {expandable && !item.href ? (
            <button type="button" className={`${itemClass} bf-sidebar__item--toggle`} onClick={toggle} aria-expanded={isOpen}>
              <span className="bf-sidebar__lead" aria-hidden="true">
                {chevron(isOpen)}
              </span>
              {itemInner(item, depth > 0)}
            </button>
          ) : (
            <>
              {expandable ? (
                <button
                  type="button"
                  className="bf-sidebar__expander"
                  onClick={toggle}
                  aria-expanded={isOpen}
                  aria-label={name ? `${name}を${isOpen ? "閉じる" : "開く"}` : isOpen ? "閉じる" : "開く"}
                >
                  {chevron(isOpen)}
                </button>
              ) : (
                <span className="bf-sidebar__lead" aria-hidden="true" />
              )}
              {expandable ? (
                <span className="bf-sidebar__name" onClick={() => openItem(item.id)}>
                  {renderItemLink(item, itemClass, itemInner(item, depth > 0))}
                </span>
              ) : (
                renderItemLink(item, itemClass, itemInner(item, depth > 0))
              )}
            </>
          )}
        </div>
        {hasChildren && isOpen && !collapsed && (
          <div className="bf-sidebar__children">{item.children!.map((child) => renderDriveNode(child, depth + 1))}</div>
        )}
      </div>
    );
  }

  /** 開け閉めできるグループか（見出しがリンクのグループと、木の開閉を持つドライブの形は対象外） */
  const isToggleSection = (s: SidebarSection) => !!s.label && !s.href && variant !== "drive";

  const edge = collapsible && !brand;
  const toggle = collapsible && (
    <button
      type="button"
      className={edge ? "bf-sidebar__edge" : "bf-sidebar__toggle"}
      onClick={toggleCollapsed}
      aria-label={collapsed ? "サイドバーを開く" : "サイドバーを折りたたむ"}
      aria-expanded={!collapsed}
      aria-controls={`bf-sidebar-${uid}`}
    >
      <span className={edge ? "bf-sidebar__edge-face" : undefined} aria-hidden="true">
        {edge ? collapsed ? <ChevronsRight /> : <ChevronsLeft /> : collapsed ? "»" : "«"}
      </span>
    </button>
  );

  const nav = (
    <nav
      id={`bf-sidebar-${uid}`}
      className={`bf-sidebar${variant === "drive" ? " bf-sidebar--drive" : ""}${collapsed ? " bf-sidebar--collapsed" : ""}`}
      aria-label={ariaLabel}
    >
      {brand && (
        <div className="bf-sidebar__head">
          <a className="bf-sidebar__brand" href={brandHref} title={collapsed ? titleOf(brand) : undefined}>
            {brand}
          </a>
          {toggle}
        </div>
      )}

      <div className="bf-sidebar__nav">
        {sections.map((section, si) => {
          const node = (item: SidebarItem) => (variant === "drive" ? renderDriveNode(item, 0) : renderNode(item, 0, section.pinnable !== false));
          const items = (
            <>
              {section.items.map(node)}
              {(section.subsections ?? [])
                .filter((sub) => sub.items.length > 0)
                .map((sub, bi) => {
                  const headId = `bf-sbsub-${uid}-${si}-${bi}`;
                  return (
                    <div className="bf-sidebar__subsection" role="group" aria-labelledby={headId} key={sub.id ?? bi}>
                      {}
                      <div className="bf-sidebar__subhead" id={headId}>
                        {sub.icon != null && <span className="bf-sidebar__subhead-icon" aria-hidden="true">{sub.icon}</span>}
                        <span className="bf-sidebar__subhead-text">{sub.label}</span>
                      </div>
                      {sub.items.map(node)}
                    </div>
                  );
                })}
            </>
          );
          const className = `bf-sidebar__section${section.label ? "" : " bf-sidebar__section--unlabeled"}`;
          if (!isToggleSection(section)) {
            return (
              <div className={className} key={section.id ?? si}>
                {section.label && renderSectionHead(section)}
                {items}
              </div>
            );
          }
          const key = section.id ?? titleOf(section.label) ?? String(si);
          const remembered = shut[key] === undefined ? section.defaultOpen !== false : !shut[key];
          const isOpen = (sectionHasActive(section) && !touched[key]) || remembered;
          const groupId = `bf-sbgroup-${uid}-${si}`;
          return (
            <div className={className} key={section.id ?? si}>
              <button
                type="button"
                className="bf-sidebar__section-label bf-sidebar__section-label--toggle"
                aria-expanded={isOpen}
                aria-controls={groupId}
                onClick={() => toggleSection(key, isOpen)}
              >
                <span className="bf-sidebar__section-icon" aria-hidden="true">{section.icon}</span>
                <span className="bf-sidebar__label">{section.label}</span>
                {chevron(isOpen)}
              </button>
              {}
              <div id={groupId} className={`bf-sidebar__group${isOpen ? "" : " bf-sidebar__group--shut"}`}>
                {items}
              </div>
            </div>
          );
        })}
      </div>

      {footer && <div className="bf-sidebar__footer">{footer}</div>}
    </nav>
  );
  return edge ? (
    <div className="bf-sidebar-frame bf-navtone">
      {toggle}
      {nav}
    </div>
  ) : (
    nav
  );
}
