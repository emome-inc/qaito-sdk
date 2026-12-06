"use client";

import type { HTMLAttributes, ReactNode, RefObject } from "react";
import { WEEKDAY_JA, weekdayColor } from "./CalendarDayHeader";
import { useCalendarHost } from "./CalendarHost";

/** YYYY-MM-DD の曜日（0 = 日曜）。端末の時差に依らない */
const dowOf = (ymd: string) => new Date(`${ymd}T00:00:00Z`).getUTCDay();

/** 1 日に並べる札の数（残りは「他 N 件」） */
export const MONTH_CELL_LIMIT = 3;

export function CalendarMonthFrame({
  weeks,
  currentMonth,
  today,
  selectedDay,
  ariaOf,
  onDayHeader,
  itemsOn,
  before,
  compact,
  cellProps,
  highlight,
  rootRef,
  rootProps,
  after,
}: {
  weeks: string[][];
  /** `YYYY-MM`（ほかの月の日は薄く） */
  currentMonth: string;
  today: string;
  selectedDay?: string;
  /** マスの読み上げ */
  ariaOf: (ymd: string) => string;
  onDayHeader: (ymd: string) => void;
  /** その日の札（並べる順）。3 件まで出し、残りは「他 N 件」 */
  itemsOn: (ymd: string) => ReactNode[];
  /** 札の前に置く読むだけの帯（Google の予定など） */
  before?: (ymd: string) => ReactNode;
  /** 狭い格子のときの短い印 */
  compact?: (ymd: string) => ReactNode;
  /** マスに渡すもの（ポインタの処理など） */
  cellProps?: (ymd: string) => HTMLAttributes<HTMLDivElement>;
  /** マスの地を塗るか（ドラッグで選んでいる範囲など） */
  highlight?: (ymd: string) => boolean;
  rootRef?: RefObject<HTMLDivElement | null>;
  rootProps?: HTMLAttributes<HTMLDivElement>;
  /** 週の行の下に積むもの（狭い格子のときの月の予定の一覧など）。行の高さ割りに加わらないよう `flex: none` で置く */
  after?: ReactNode;
}) {
  const line = "var(--bf-border-w) solid var(--bf-border)";
  const { isHoliday } = useCalendarHost();
  return (
    <div
      ref={rootRef}
      {...rootProps}
      style={{
        display: "flex",
        flexDirection: "column",
        flex: "1 1 auto",
        borderTop: line,
        borderInlineStart: line,
        ...rootProps?.style,
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          flex: "none",
        }}
      >
        {}
        {(weeks[0] ?? []).map(dowOf).map((i) => (
          <div
            key={i}
            style={{
              textAlign: "center",
              padding: "var(--bf-space-1) 0",
              fontSize: "var(--bf-font-xs)",
              fontWeight: 600,
              color:
                i === 0
                  ? "var(--bf-danger)"
                  : i === 6
                    ? "var(--bf-primary)"
                    : "var(--bf-muted-fg)",
              borderInlineEnd: line,
              borderBottom: line,
            }}
          >
            {WEEKDAY_JA[i]}
          </div>
        ))}
      </div>
      {weeks.map((week) => (
        <div
          key={week[0]}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            flex: "1 0 6.5rem",
          }}
        >
          {week.map((d) => {
            const items = itemsOn(d);
            const shown = items.slice(0, MONTH_CELL_LIMIT);
            const rest = items.length - shown.length;
            const inMonth = d.slice(0, 7) === currentMonth;
            const isToday = d === today;
            const extra = cellProps?.(d);
            return (
              <div
                key={d}
                data-ymd={d}
                role="group"
                aria-label={ariaOf(d)}
                {...extra}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  minWidth: 0,
                  borderInlineEnd: line,
                  borderBottom: line,
                  outline:
                    d === selectedDay
                      ? "2px solid var(--bf-primary)"
                      : undefined,
                  outlineOffset: "-2px",
                  background: highlight?.(d)
                    ? "color-mix(in oklch, var(--bf-primary) 18%, transparent)"
                    : inMonth
                      ? "transparent"
                      : "color-mix(in oklch, var(--bf-muted-fg) 5%, transparent)",
                  touchAction: "pan-y",
                  cursor: "pointer",
                  ...extra?.style,
                }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onDayHeader(d)}
                  aria-label={`${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日の日の表示へ`}
                  aria-current={isToday ? "date" : undefined}
                  style={{
                    alignSelf: "flex-start",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minWidth: "var(--bf-tap-min)",
                    minHeight: "var(--bf-tap-min)",
                    padding: 0,
                    background: "none",
                    border: 0,
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "calc(1.9rem * var(--bf-scale))",
                      height: "calc(1.9rem * var(--bf-scale))",
                      borderRadius: "50%",
                      fontSize: "var(--bf-font-base)",
                      fontWeight: 700,
                      background: isToday ? "var(--bf-primary)" : "transparent",
                      color: isToday
                        ? "var(--bf-primary-fg, #fff)"
                        : !inMonth
                          ? "var(--bf-muted-fg)"
                          : weekdayColor(d, isHoliday) === "var(--bf-danger)"
                            ? "var(--bf-danger)"
                            : "var(--bf-fg)",
                    }}
                  >
                    {Number(d.slice(8, 10))}
                  </span>
                </button>
                <span
                  className={compact ? "bf-cal-full" : undefined}
                  style={{
                    ...(compact ? {} : { display: "flex" }),
                    flexDirection: "column",
                    gap: "1px",
                    padding: "0 2px 2px",
                    minWidth: 0,
                  }}
                >
                  {before?.(d)}
                  {shown}
                  {rest > 0 && (
                    <span
                      style={{
                        fontSize: "var(--bf-font-xs)",
                        color: "var(--bf-muted-fg)",
                      }}
                    >
                      他 {rest} 件
                    </span>
                  )}
                </span>
                {compact && (
                  <span
                    className="bf-cal-compact"
                    aria-hidden="true"
                    style={{
                      flexDirection: "column",
                      gap: "1px",
                      padding: "0 0 2px",
                    }}
                  >
                    {compact(d)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ))}
      {after}
    </div>
  );
}
