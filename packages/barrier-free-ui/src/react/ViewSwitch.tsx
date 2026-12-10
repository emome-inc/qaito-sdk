"use client";

import { Fragment, type KeyboardEvent, type ReactNode } from "react";

/** タブの色（テーマで差し替わらないトークンから作る。今いるタブはその色の面、もう一方はその色の文字と薄い面） */
export type ViewSwitchTone = "primary" | "secondary" | "accent" | "info";

export type ViewSwitchItem = {
  id: string;
  label: ReactNode;
  /** 狭い幅で名前を詰めるときの短い名前（読み上げは `label` のまま） */
  shortLabel?: ReactNode;
  /** 読み上げの名前（`label` が文字でないとき・短い名前を出すとき） */
  ariaLabel?: string;
  href: string;
  active?: boolean;
  tone?: ViewSwitchTone;
  /** このタブの前を空ける（ほかのタブの並びと種類の違うタブを離して見せる。例: 顧客管理の「管理」）。飾りの空きで、読み上げ・キーの移動は変わらない */
  gapBefore?: boolean;
};

export type ViewSwitchLinkProps = {
  href: string;
  className: string;
  children: ReactNode;
  role: "tab";
  "aria-selected": boolean;
  tabIndex: number;
  "data-tone"?: ViewSwitchTone;
  "aria-label"?: string;
};

export type ViewSwitchProps = {
  items: readonly ViewSwitchItem[];
  /** 読み上げ名（例「画面の切り替え」） */
  label: string;
  renderLink?: (props: ViewSwitchLinkProps) => ReactNode;
};

export function ViewSwitch({ items, label, renderLink }: ViewSwitchProps) {
  const link = (p: ViewSwitchLinkProps) =>
    renderLink ? (
      renderLink(p)
    ) : (
      <a href={p.href} className={p.className} role={p.role} aria-selected={p["aria-selected"]} tabIndex={p.tabIndex} data-tone={p["data-tone"]} aria-label={p["aria-label"]}>
        {p.children}
      </a>
    );
  const anyActive = items.some((i) => i.active);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const list = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]'));
    const at = list.findIndex((el) => el === document.activeElement);
    if (at < 0) return;
    e.preventDefault();
    list[e.key === "ArrowRight" ? (at + 1) % list.length : (at - 1 + list.length) % list.length]?.focus();
  }

  return (
    <div className="bf-viewswitch" role="tablist" aria-label={label} onKeyDown={onKey}>
      {items.map((it, i) => (
        <Fragment key={it.id}>
          {it.gapBefore ? <span className="bf-viewswitch__gap" aria-hidden="true" /> : null}
          {link({
            href: it.href,
            className: "bf-viewswitch__tab",
            role: "tab",
            "aria-selected": !!it.active,
            tabIndex: it.active || (!anyActive && i === 0) ? 0 : -1,
            "data-tone": it.tone,
            "aria-label": it.ariaLabel,
            children:
              it.shortLabel !== undefined ? (
                <>
                  <span className="bf-viewswitch__long">{it.label}</span>
                  <span className="bf-viewswitch__short" aria-hidden="true">
                    {it.shortLabel}
                  </span>
                </>
              ) : (
                it.label
              ),
          })}
        </Fragment>
      ))}
    </div>
  );
}

export function SwitchBar({ switcher, children, trailing }: { switcher: ReactNode; children?: ReactNode; trailing?: ReactNode }) {
  return (
    <div className="bf-switchbar">
      <div className="bf-switchbar__switch">{switcher}</div>
      <div className="bf-switchbar__body">{children}</div>
      {trailing ? <div className="bf-switchbar__trailing">{trailing}</div> : null}
    </div>
  );
}
