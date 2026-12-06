"use client";

import type { CSSProperties, ReactNode } from "react";
import { useCalendarHost } from "./CalendarHost";
import {
  CALENDAR_VIEW_LABEL,
  type CalendarViewMode,
} from "./calendar-view-mode";

const NAV_LINK: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: "var(--bf-tap-min)",
  minWidth: "var(--bf-tap-min)",
  padding: "0 var(--bf-space-3)",
  border: "var(--bf-border-w) solid var(--bf-border)",
  fontSize: "var(--bf-font-sm)",
  fontWeight: 700,
  color: "var(--bf-fg)",
  textDecoration: "none",
};

const DEFAULT_VIEWS: { value: CalendarViewMode; label: string }[] = (
  ["day", "week", "month"] as const
).map((value) => ({ value, label: CALENDAR_VIEW_LABEL[value] }));

export function CalendarToolbar<V extends string = CalendarViewMode>({
  view,
  heading,
  headingLabel,
  prevHref,
  todayHref,
  nextHref,
  viewHref,
  onNavigate,
  extra,
  headingLevel = 1,
  views = DEFAULT_VIEWS as unknown as { value: V; label: string }[],
  unitLabel,
}: {
  view: V;
  /** 選べる表示（既定は 日 週 月） */
  views?: { value: V; label: string }[];
  /** 前後の送りの単位の名前（「前の週」など。既定は今の表示の名前） */
  unitLabel?: string;
  heading: ReactNode;
  /** 見出しの読み上げ（見出しを短く書いたときの全文） */
  headingLabel?: string;
  prevHref: string;
  todayHref: string;
  nextHref: string;
  /** その表示へ移る先 */
  viewHref: (view: V) => string;
  onNavigate?: (href: string) => void;
  /** 右端に足すもの（設定の歯車など） */
  extra?: ReactNode;
  /** 見出しの段（ページの見出しを別に持つ面は 2） */
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const { renderLink } = useCalendarHost();
  const unit =
    unitLabel ?? views.find((option) => option.value === view)?.label ?? "";
  const go = onNavigate
    ? (href: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
        if (
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        )
          return;
        event.preventDefault();
        onNavigate(href);
      }
    : () => undefined;
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "var(--bf-space-3)",
      }}
    >
      <span
        role="group"
        aria-label={`${unit}の切り替え`}
        style={{ display: "inline-flex", gap: "var(--bf-space-2)" }}
      >
        {renderLink({
          href: prevHref,
          onClick: go(prevHref),
          "aria-label": `前の${unit}`,
          style: NAV_LINK,
          children: "‹",
        })}
        {renderLink({
          href: todayHref,
          onClick: go(todayHref),
          style: NAV_LINK,
          children: "今日",
        })}
        {renderLink({
          href: nextHref,
          onClick: go(nextHref),
          "aria-label": `次の${unit}`,
          style: NAV_LINK,
          children: "›",
        })}
      </span>
      <Heading
        aria-label={headingLabel}
        style={{ margin: 0, fontSize: "var(--bf-font-lg)", fontWeight: 700 }}
      >
        {heading}
      </Heading>
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "var(--bf-space-2)",
          marginInlineStart: "auto",
        }}
      >
        <span
          role="group"
          aria-label="表示の切り替え"
          style={{ display: "inline-flex", gap: "var(--bf-space-2)" }}
        >
          {views.map(({ value: v, label }) => {
            const href = viewHref(v);
            return (
              <span key={v} style={{ display: "contents" }}>
                {renderLink({
                  href,
                  onClick: go(href),
                  "aria-current": v === view ? "page" : undefined,
                  style: {
                    ...NAV_LINK,
                    ...(v === view
                      ? {
                          background: "var(--bf-primary)",
                          color: "var(--bf-primary-fg, #fff)",
                          border: "var(--bf-border-w) solid var(--bf-primary)",
                        }
                      : {}),
                  },
                  children: label,
                })}
              </span>
            );
          })}
        </span>
        {extra}
      </span>
    </div>
  );
}
