"use client";

import type { ReactNode } from "react";
import { useCalendarHost } from "./CalendarHost";

export const WEEKDAY_JA = ["日", "月", "火", "水", "木", "金", "土"];

/** 曜日の字の色（日・祝は赤、土は主の色、ほかは控えめ）。祝日は `CalendarHostProvider` が渡す */
export function weekdayColor(
  ymd: string,
  isHoliday: (ymd: string) => boolean,
): string {
  const dow = new Date(`${ymd}T00:00:00Z`).getUTCDay();
  if (dow === 0 || isHoliday(ymd)) return "var(--bf-danger)";
  if (dow === 6) return "var(--bf-primary)";
  return "var(--bf-muted-fg)";
}

export function CalendarDayHeader({
  ymd,
  today,
  onPick,
  extras,
}: {
  ymd: string;
  today: string;
  onPick: (ymd: string) => void;
  extras?: ReactNode;
}) {
  const dow = new Date(`${ymd}T00:00:00Z`).getUTCDay();
  const isToday = ymd === today;
  const color = weekdayColor(ymd, useCalendarHost().isHoliday);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "var(--bf-space-1) 2px",
        minWidth: 0,
        borderInlineStart: "var(--bf-border-w) solid var(--bf-border)",
      }}
    >
      <button
        type="button"
        onClick={() => onPick(ymd)}
        aria-label={`${Number(ymd.slice(5, 7))}月${Number(ymd.slice(8, 10))}日（${WEEKDAY_JA[dow]}）の日の表示へ`}
        aria-current={isToday ? "date" : undefined}
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 2,
          minHeight: "var(--bf-tap-min)",
          minWidth: "var(--bf-tap-min)",
          background: "none",
          border: 0,
          cursor: "pointer",
          color: "inherit",
          font: "inherit",
        }}
      >
        <span style={{ fontSize: "var(--bf-font-xs)", fontWeight: 600, color }}>
          {WEEKDAY_JA[dow]}
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "calc(2rem * var(--bf-scale))",
            height: "calc(2rem * var(--bf-scale))",
            borderRadius: "50%",
            fontSize: "var(--bf-font-lg)",
            fontWeight: 700,
            background: isToday ? "var(--bf-primary)" : "transparent",
            color: isToday ? "var(--bf-primary-fg, #fff)" : "var(--bf-fg)",
          }}
        >
          {Number(ymd.slice(8, 10))}
        </span>
      </button>
      {extras ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 1,
            width: "100%",
            minWidth: 0,
          }}
        >
          {extras}
        </div>
      ) : null}
    </div>
  );
}
