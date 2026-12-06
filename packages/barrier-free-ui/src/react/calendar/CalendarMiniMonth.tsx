"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { Button } from "../Button";
import { Dialog } from "../Dialog";
import { addDays, addMonths, monthGridRange } from "./calendar-dates";

const WEEKDAY_JA = ["日", "月", "火", "水", "木", "金", "土"];

export function CalendarMiniMonth({
  selected,
  today,
  onPick,
  todayButton = false,
  rangeStart,
  rangeEnd,
}: {
  selected: string;
  today: string;
  onPick: (ymd: string) => void;
  /** 月送りの間に「今日」を置く（押すと今日の月に戻り、今日を選ぶ） */
  todayButton?: boolean;
  /** 表示中の期間（両端を含む・JST の `YYYY-MM-DD`）。渡すとその日々に薄い帯を引く */
  rangeStart?: string;
  rangeEnd?: string;
}) {
  const [month, setMonth] = useState(selected.slice(0, 7) + "-01");
  const [synced, setSynced] = useState(selected);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(selected.slice(0, 7) + "-01");
  if (selected !== synced) {
    setSynced(selected);
    setMonth(selected.slice(0, 7) + "-01");
  }
  const [y, m] = month.split("-").map((v) => Number(v));
  const nav: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: "var(--bf-tap-min)",
    minHeight: "var(--bf-tap-min)",
    border: 0,
    background: "none",
    cursor: "pointer",
    fontSize: "var(--bf-font-base)",
    color: "var(--bf-fg)",
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: "var(--bf-space-1)",
        }}
      >
        <button
          type="button"
          onClick={() => {
            setPickerMonth(month);
            setPickerOpen(true);
          }}
          aria-haspopup="dialog"
          aria-label={`${y}年${m}月、カレンダーで日を選ぶ`}
          style={{
            font: "inherit",
            fontWeight: 700,
            fontSize: "var(--bf-font-sm)",
            minHeight: "var(--bf-tap-min)",
            padding: "0 var(--bf-space-1)",
            border: 0,
            background: "none",
            color: "var(--bf-fg)",
            cursor: "pointer",
            textDecoration: "underline",
            textDecorationStyle: "dotted",
            textUnderlineOffset: "4px",
            whiteSpace: "nowrap",
          }}
        >
          {y}年{m}月
        </button>
        <span style={{ display: "inline-flex", alignItems: "center", flexWrap: "nowrap", marginInlineStart: "auto" }}>
          <button
            type="button"
            style={nav}
            aria-label="前の月"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          {todayButton && (
            <button
              type="button"
              style={{ ...nav, fontSize: "var(--bf-font-sm)", whiteSpace: "nowrap" }}
              onClick={() => {
                setMonth(today.slice(0, 7) + "-01");
                onPick(today);
              }}
            >
              今日
            </button>
          )}
          <button
            type="button"
            style={nav}
            aria-label="次の月"
            onClick={() => setMonth(addMonths(month, 1))}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </span>
      </div>
      <DayGrid
        month={month}
        today={today}
        selected={selected}
        onPick={onPick}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
      />

      <Dialog
        open={pickerOpen}
        title="日を選ぶ"
        description="日を押すと、その日の予定に移ります。"
        onClose={() => setPickerOpen(false)}
        body={
          <div style={{ display: "grid", gap: "var(--bf-space-2)" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <button
                type="button"
                style={nav}
                aria-label="前の月"
                onClick={() => setPickerMonth(addMonths(pickerMonth, -1))}
              >
                ‹
              </button>
              <strong
                style={{
                  fontSize: "var(--bf-font-lg)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {Number(pickerMonth.slice(0, 4))}年
                {Number(pickerMonth.slice(5, 7))}月
              </strong>
              <button
                type="button"
                style={nav}
                aria-label="次の月"
                onClick={() => setPickerMonth(addMonths(pickerMonth, 1))}
              >
                ›
              </button>
            </div>
            <DayGrid
              month={pickerMonth}
              today={today}
              selected={selected}
              large
              onPick={(d) => {
                setPickerOpen(false);
                onPick(d);
              }}
            />
          </div>
        }
      >
        <Button variant="secondary" onClick={() => setPickerOpen(false)}>
          閉じる
        </Button>
      </Dialog>
    </div>
  );
}

/** 月の日の並び（曜日の見出し + 日の数字）。小さい月と、月の名前から開く大きい月が使う */
function DayGrid({
  month,
  today,
  selected,
  onPick,
  rangeStart,
  rangeEnd,
  large = false,
}: {
  /** その月の 1 日 */
  month: string;
  today: string;
  selected: string;
  onPick: (ymd: string) => void;
  rangeStart?: string;
  rangeEnd?: string;
  large?: boolean;
}) {
  const grid = monthGridRange(month);
  const days: string[] = [];
  for (let d = grid.from; d <= grid.to; d = addDays(d, 1)) days.push(d);
  const [y, m] = month.split("-").map((v) => Number(v));
  return (
    <div
      role="grid"
      aria-label={`${y}年${m}月`}
      style={{
        flex: "1 1 auto",
        display: "grid",
        gridTemplateColumns: "repeat(7, minmax(var(--bf-tap-min), 1fr))",
        gridTemplateRows: `auto repeat(${days.length / 7}, minmax(var(--bf-tap-min), 1fr))`,
        textAlign: "center",
      }}
    >
      {WEEKDAY_JA.map((w) => (
        <span
          key={w}
          role="columnheader"
          style={{
            fontSize: "var(--bf-font-xs)",
            lineHeight: 1.2,
            color: "var(--bf-muted-fg)",
          }}
        >
          {w}
        </span>
      ))}
      {days.map((d) => {
        const isToday = d === today;
        const isSel = d === selected;
        const inMonth = d.slice(0, 7) === month.slice(0, 7);
        const inRange =
          rangeStart !== undefined &&
          rangeEnd !== undefined &&
          rangeStart <= d &&
          d <= rangeEnd;
        return (
          <button
            key={d}
            type="button"
            role="gridcell"
            aria-selected={isSel}
            aria-current={isToday ? "date" : undefined}
            aria-label={`${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日${isToday ? "（今日）" : ""}`}
            onClick={() => onPick(d)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "var(--bf-tap-min)",
              padding: 0,
              border: 0,
              background: inRange
                ? "color-mix(in oklch, var(--bf-primary) 14%, transparent)"
                : "none",
              cursor: "pointer",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: large
                  ? "calc(2.25rem * var(--bf-scale))"
                  : "calc(1.75rem * var(--bf-scale))",
                height: large
                  ? "calc(2.25rem * var(--bf-scale))"
                  : "calc(1.75rem * var(--bf-scale))",
                borderRadius: "50%",
                fontSize: large ? "var(--bf-font-base)" : "var(--bf-font-xs)",
                fontWeight: isToday || isSel ? 700 : 400,
                background: isToday ? "var(--bf-primary)" : "transparent",
                border:
                  isSel && !isToday
                    ? "2px solid var(--bf-primary)"
                    : "2px solid transparent",
                color: isToday
                  ? "var(--bf-primary-fg, #fff)"
                  : inMonth
                    ? "var(--bf-fg)"
                    : "var(--bf-muted-fg)",
              }}
            >
              {Number(d.slice(8, 10))}
            </span>
          </button>
        );
      })}
    </div>
  );
}
