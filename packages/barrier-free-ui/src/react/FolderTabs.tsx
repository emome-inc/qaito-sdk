"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type FolderTab = {
  value: string;
  label: ReactNode;
  /** 名前の左の絵（任意・SVG） */
  icon?: ReactNode;
  /** 件数の印（任意） */
  count?: number;
  /** リンクで画面を移るタブ（(a) の使い方）。無ければその場で切り替えるタブ */
  href?: string;
};

export type FolderTabsLinkProps = {
  href: string;
  className: string;
  children: ReactNode;
  "aria-current"?: "page";
};

export type FolderTabsProps = {
  tabs: readonly FolderTab[];
  /** 並びの読み上げ名 */
  label?: string;
  /** 今のタブ（(a) では今の画面・(b) では制御する値）。省くと (b) は defaultValue → 先頭 */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** 中身を受ける枠を付けるか（既定 true） */
  panel?: boolean;
  /** 中身（(b) は今のタブの値を受け取る関数も可） */
  children?: ReactNode | ((active: string) => ReactNode);
  /**
   * (b) でタブごとの中身を、タブの value をキーにした対応表で渡す（server からも渡せる ReactNode）。渡すと**全部のタブの中身を描いたまま、
   * 今のタブ以外を隠す**（hidden）。入力欄のあるタブを移っても、入れた値が消えない。渡したときは children は使わない
   */
  panels?: Readonly<Record<string, ReactNode>>;
  /** (a) のリンクのレンダラ差し替え（Next.js の <Link> 等）。既定は <a> */
  renderLink?: (props: FolderTabsLinkProps) => ReactNode;
  /** tab / panel の aria id の土台（rewrite で配信される面では安定 id を渡す。Tabs と同じ） */
  id?: string;
};

export function FolderTabs({ tabs, label, value, defaultValue, onChange, panel = true, children, panels, renderLink, id }: FolderTabsProps) {
  const linkMode = tabs.some((t) => t.href !== undefined);
  const [uncontrolled, setUncontrolled] = useState(defaultValue ?? tabs[0]?.value ?? "");
  const active = value ?? uncontrolled;
  const autoId = useId();
  const baseId = id ?? autoId;
  const refs = useRef<(HTMLElement | null)[]>([]);

  const select = (v: string) => {
    if (value === undefined) setUncontrolled(v);
    onChange?.(v);
  };

  function onKey(e: KeyboardEvent, idx: number) {
    const last = tabs.length - 1;
    const to = e.key === "ArrowRight" ? (idx === last ? 0 : idx + 1) : e.key === "ArrowLeft" ? (idx === 0 ? last : idx - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    select(tabs[to].value);
    refs.current[to]?.focus();
  }

  const face = (t: FolderTab) => (
    <>
      {t.icon ? (
        <span className="bf-foldertabs__icon" aria-hidden="true">
          {t.icon}
        </span>
      ) : null}
      <span>{t.label}</span>
      {typeof t.count === "number" ? <span className="bf-foldertabs__count">{t.count}</span> : null}
    </>
  );

  const keep =
    panels && !linkMode
      ? tabs.map((t) => (
          <div
            key={t.value}
            role="tabpanel"
            id={`${baseId}-panel-${t.value}`}
            aria-labelledby={`${baseId}-tab-${t.value}`}
            hidden={t.value !== active}
            tabIndex={0}
            className="bf-foldertabs__pane"
          >
            {panels[t.value]}
          </div>
        ))
      : null;
  const body = keep ?? (typeof children === "function" ? children(active) : children);

  return (
    <div className="bf-foldertabs" data-panel={panel ? "" : undefined}>
      {linkMode ? (
        <nav className="bf-foldertabs__list" aria-label={label}>
          {tabs.map((t) => {
            const current = t.value === active;
            const p: FolderTabsLinkProps = {
              href: t.href ?? "#",
              className: "bf-foldertabs__tab",
              "aria-current": current ? "page" : undefined,
              children: face(t),
            };
            return (
              <span key={t.value} className="bf-foldertabs__cell">
                {renderLink ? renderLink(p) : (
                  <a href={p.href} className={p.className} aria-current={p["aria-current"]}>
                    {p.children}
                  </a>
                )}
              </span>
            );
          })}
        </nav>
      ) : (
        <div className="bf-foldertabs__list" role="tablist" aria-label={label}>
          {tabs.map((t, idx) => {
            const selected = t.value === active;
            return (
              <span key={t.value} className="bf-foldertabs__cell">
                <button
                  ref={(el) => {
                    refs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${t.value}`}
                  aria-selected={selected}
                  aria-controls={panels ? `${baseId}-panel-${t.value}` : panel ? `${baseId}-panel` : undefined}
                  tabIndex={selected ? 0 : -1}
                  className="bf-foldertabs__tab"
                  onClick={() => select(t.value)}
                  onKeyDown={(e) => onKey(e, idx)}
                >
                  {face(t)}
                </button>
              </span>
            );
          })}
        </div>
      )}
      {panel ? (
        <div
          className="bf-foldertabs__panel"
          {...(linkMode || keep
            ? {}
            : { role: "tabpanel", id: `${baseId}-panel`, "aria-labelledby": `${baseId}-tab-${active}`, tabIndex: 0 })}
        >
          {body}
        </div>
      ) : (
        body
      )}
    </div>
  );
}
