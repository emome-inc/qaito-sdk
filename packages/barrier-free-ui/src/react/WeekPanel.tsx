"use client";

import { useState, type ElementType, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, buttonLinkProps } from "./Button";
import { Dialog } from "./Dialog";
import { addDays } from "./date-ymd";
import { monthDay, shiftMonth, weekStartOf, weekdayHeaders, type WeekStartsOn } from "./period-dates";

export type WeekPanelProps = {
  /** 出している週の月曜（YYYY-MM-DD）。 */
  weekStart: string;
  /** 今日（JST・YYYY-MM-DD）。カレンダーで今日に印を付けるだけに使う。 */
  today: string;
  /** 前の週・次の週へのリンク（ページが組み立てる）。 */
  prevHref: string;
  nextHref: string;
  /**
   * 任意の週へのリンクの型紙。`week=` の値が `__WEEK__` になっているので、
   * 行きたい週の月曜で差し替えて使う（関数は Server Component から渡せないため文字列で受ける）。
   */
  weekHrefTemplate: string;
  /** その週の操作（状態ごとのボタン）。 */
  children?: ReactNode;
  /** カレンダーの説明（どこへ移るか）。 */
  pickerDescription?: string;
  /** 移動に使う部品（Next の `Link` など）。既定は `<a>`（押すと画面全体を読み直す） */
  linkAs?: ElementType;
};

export function WeekPanel({
  weekStart,
  today,
  prevHref,
  nextHref,
  weekHrefTemplate,
  children,
  pickerDescription = "行を押すと、その週に移ります。",
  linkAs: LinkTag = "a",
}: WeekPanelProps) {
  const range = `${monthDay(weekStart)}〜${monthDay(addDays(weekStart, 6))}`;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [month, setMonth] = useState(weekStart.slice(0, 7));
  const hrefOfWeek = (monday: string) => weekHrefTemplate.replace("__WEEK__", monday);

  return (
    <section
      aria-label="週を選ぶ"
      style={{ display: "grid", gap: "var(--bf-space-3)", alignContent: "center", height: "100%" }}
    >
      {}
      <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: "var(--bf-space-1)" }}>
        <LinkTag href={prevHref} aria-label="前の週" {...buttonLinkProps("ghost", "sm")}>
          <ChevronLeft size={18} aria-hidden="true" />
        </LinkTag>
        {}
        <button
          type="button"
          onClick={() => {
            setMonth(weekStart.slice(0, 7));
            setPickerOpen(true);
          }}
          aria-haspopup="dialog"
          title="カレンダーで週を選ぶ"
          style={{
            font: "inherit",
            fontSize: "var(--bf-font-lg)",
            fontWeight: 700,
            whiteSpace: "nowrap",
            fontVariantNumeric: "tabular-nums",
            textAlign: "center",
            minWidth: "7.5em",
            minHeight: "var(--bf-tap-min)",
            background: "none",
            border: "none",
            color: "var(--bf-fg)",
            cursor: "pointer",
            padding: "var(--bf-space-1) var(--bf-space-2)",
            textDecoration: "underline",
            textDecorationStyle: "dotted",
            textUnderlineOffset: "4px",
          }}
        >
          {range}
        </button>
        <LinkTag href={nextHref} aria-label="次の週" {...buttonLinkProps("ghost", "sm")}>
          <ChevronRight size={18} aria-hidden="true" />
        </LinkTag>
      </div>

      {}
      {children && <div style={{ display: "grid", gap: "var(--bf-space-2)" }}>{children}</div>}

      {}
      <Dialog
        open={pickerOpen}
        title="週を選ぶ"
        description={pickerDescription}
        onClose={() => setPickerOpen(false)}
        body={
          <div style={{ display: "grid", gap: "var(--bf-space-2)" }}>
            <WeekCalendar
              month={month}
              onMonthChange={setMonth}
              today={today}
              selected={weekStart}
              hrefOf={hrefOfWeek}
              linkAs={LinkTag}
              onPick={() => setPickerOpen(false)}
            />
          </div>
        }
      >
        <Button variant="secondary" onClick={() => setPickerOpen(false)}>
          閉じる
        </Button>
      </Dialog>
    </section>
  );
}

/**
 * 月のカレンダーで週を選ぶ（行を押すとその週）。`hrefOf` を渡すとリンク、渡さなければボタンで `onPick` を呼ぶ。
 * `isEnabled` が false の週は押せない（薄く出す）。
 */
export function WeekCalendar({
  month,
  onMonthChange,
  today,
  selected,
  hrefOf,
  onPick,
  isEnabled,
  weekStartsOn = "monday",
  linkAs: LinkTag = "a",
}: {
  month: string;
  onMonthChange: (month: string) => void;
  today: string;
  /** 選んでいる週の始まりの日 */
  selected: string | null;
  /** 週の始まりの日（weekStartsOn の曜日）を受け取る */
  hrefOf?: (weekStart: string) => string;
  onPick?: (weekStart: string) => void;
  isEnabled?: (weekStart: string) => boolean;
  /** 週の始まり。既定は月曜 */
  weekStartsOn?: WeekStartsOn;
  /** 移動に使う部品（Next の `Link` など）。既定は `<a>`（押すと画面全体を読み直す） */
  linkAs?: ElementType;
}) {
  const gridStart = weekStartOf(`${month}-01`, weekStartsOn);
  const weeks = Array.from({ length: 6 }, (_, i) => addDays(gridStart, i * 7));
  return (
    <div style={{ display: "grid", gap: "var(--bf-space-2)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center" }}>
              <Button variant="ghost" size="sm" aria-label="前の月" onClick={() => onMonthChange(shiftMonth(month, -1))}>
                <ChevronLeft size={18} aria-hidden="true" />
              </Button>
              <strong style={{ textAlign: "center", fontSize: "var(--bf-font-lg)", fontVariantNumeric: "tabular-nums" }}>
                {Number(month.slice(0, 4))}年{Number(month.slice(5, 7))}月
              </strong>
              <Button variant="ghost" size="sm" aria-label="次の月" onClick={() => onMonthChange(shiftMonth(month, 1))}>
                <ChevronRight size={18} aria-hidden="true" />
              </Button>
            </div>

            <div
              aria-hidden="true"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7, 1fr)",
                fontSize: "var(--bf-font-xs)",
                color: "var(--bf-muted-fg)",
                textAlign: "center",
              }}
            >
              {weekdayHeaders(weekStartsOn).map((w) => (
                <span key={w} style={{ padding: "2px 0" }}>
                  {w}
                </span>
              ))}
            </div>

            <div style={{ display: "grid", gap: "2px" }}>
              {weeks.map((monday) => {
                const current = monday === selected;
                const enabled = isEnabled ? isEnabled(monday) : true;
                const label = `${monthDay(monday)}〜${monthDay(addDays(monday, 6))} の週`;
                const rowStyle = {
                  display: "grid",
                  gridTemplateColumns: "repeat(7, 1fr)",
                  width: "100%",
                  padding: 0,
                  font: "inherit",
                  textDecoration: "none",
                  color: "var(--bf-fg)",
                  border: `1px solid ${current ? "var(--bf-primary)" : "transparent"}`,
                  background: current ? "color-mix(in oklch, var(--bf-primary) 12%, transparent)" : "transparent",
                  cursor: enabled ? "pointer" : "default",
                  opacity: enabled ? 1 : 0.35,
                } as const;
                const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((date) => {
                  const outside = date.slice(0, 7) !== month;
                  const isToday = date === today;
                  return (
                    <span
                      key={date}
                      style={{
                        padding: "var(--bf-space-2) 0",
                        textAlign: "center",
                        fontVariantNumeric: "tabular-nums",
                        fontSize: "var(--bf-font-sm)",
                        fontWeight: isToday ? 700 : 400,
                        color: outside ? "var(--bf-muted-fg)" : isToday ? "var(--bf-primary)" : "inherit",
                      }}
                    >
                      {Number(date.slice(8, 10))}
                    </span>
                  );
                });
                if (hrefOf && enabled) {
                  return (
                    <LinkTag
                      key={monday}
                      href={hrefOf(monday)}
                      onClick={() => onPick?.(monday)}
                      aria-label={label}
                      aria-current={current ? "true" : undefined}
                      style={rowStyle}
                    >
                      {days}
                    </LinkTag>
                  );
                }
                return (
                  <button
                    key={monday}
                    type="button"
                    disabled={!enabled}
                    onClick={() => onPick?.(monday)}
                    aria-label={label}
                    aria-pressed={current}
                    style={rowStyle}
                  >
                    {days}
                  </button>
                );
              })}
            </div>
    </div>
  );
}
