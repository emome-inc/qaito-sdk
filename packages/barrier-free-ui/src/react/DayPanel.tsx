"use client";

import { useState, type CSSProperties, type ElementType } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, buttonLinkProps } from "./Button";
import { Dialog } from "./Dialog";
import { addDays } from "./date-ymd";
import { WEEKDAYS, mondayOf, shiftMonth, shortDayLabel, weekStartOf, weekdayHeaders, type WeekStartsOn } from "./period-dates";

export type DayPanelProps = {
  /** 出している日（YYYY-MM-DD）。 */
  date: string;
  /** 今日（JST・YYYY-MM-DD）。カレンダーの印と「今日」ボタンに使う。 */
  today: string;
  /** 前の日・次の日へのリンク（ページが組み立てる）。 */
  prevHref: string;
  nextHref: string;
  /**
   * 任意の日へのリンクの型紙。`date=` の値が `__DATE__` になっているので、
   * 行きたい日で差し替えて使う（関数は Server Component から渡せないため文字列で受ける）。
   */
  dayHrefTemplate: string;
  /** 印を付ける日（YYYY-MM-DD）= 下線。 */
  markedDays: readonly string[];
  /** 済んだ日（YYYY-MM-DD）= 塗り。`markedDays` との差が「まだ済んでいない日」。省略可。 */
  doneDays?: readonly string[];
  /** 日の状態の言い方（読み上げ・説明用）。面ごとに違うので受ける。 */
  stateLabels?: { none: string; open: string; done: string };
  /** カレンダーの説明（どこへ移るか・印の意味）。 */
  pickerDescription?: string;
  /**
   * 見せ方。`panel`（既定）= 枠の中に置く形。`inline` = 題名や帯の中に置く小さめの形（操作は同じで、文字の大きさ・太さを
   * 周りに合わせ、日付の幅を固定しない）
   */
  variant?: "panel" | "inline";
  /** inline のときの矢印と日付の高さ（px・既定 32） */
  inlineSize?: number;
  /** panel（既定）のときの矢印と日付の高さ（px）。省くと押せる面の 44px。見た目は panel のまま大きさだけ詰めたい置き場が渡す */
  controlSize?: number;
  /** 移動に使う部品（Next の `Link` など）。既定は `<a>`（押すと画面全体を読み直す） */
  linkAs?: ElementType;
};

const DEFAULT_STATE_LABELS = { none: "", open: "印あり", done: "済み" };

export function DayPanel({
  date,
  today,
  prevHref,
  nextHref,
  dayHrefTemplate,
  markedDays,
  doneDays = [],
  stateLabels = DEFAULT_STATE_LABELS,
  pickerDescription = "日を押すと、その日に移ります。",
  variant = "panel",
  inlineSize = 32,
  controlSize,
  linkAs: LinkTag = "a",
}: DayPanelProps) {
  const inline = variant === "inline";
  const arrowStyle: CSSProperties | undefined = inline
    ? { minHeight: inlineSize, minWidth: inlineSize, height: inlineSize, paddingInline: 0, justifyContent: "center" }
    : controlSize
      ? { minHeight: controlSize, minWidth: controlSize, height: controlSize, paddingInline: 0, justifyContent: "center" }
      : undefined;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [month, setMonth] = useState(date.slice(0, 7));
  const hrefOfDay = (ymd: string) => dayHrefTemplate.replace("__DATE__", ymd);
  const marked = new Set(markedDays);
  const done = new Set(doneDays);

  const gridStart = mondayOf(`${month}-01`);
  const weeks = Array.from({ length: 6 }, (_, i) => addDays(gridStart, i * 7));

  return (
    <section
      aria-label="日を選ぶ"
      style={inline ? { display: "inline-flex", alignItems: "center" } : { display: "grid", gap: "var(--bf-space-3)" }}
    >
      {}
      <div
        style={
          inline
            ? { display: "inline-flex", alignItems: "center", gap: 2 }
            : { display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: "var(--bf-space-1)" }
        }
      >
        <LinkTag href={prevHref} aria-label="前の日" {...buttonLinkProps("ghost", "sm")} style={arrowStyle}>
          <ChevronLeft size={18} aria-hidden="true" />
        </LinkTag>
        <button
          type="button"
          onClick={() => {
            setMonth(date.slice(0, 7));
            setPickerOpen(true);
          }}
          aria-haspopup="dialog"
          title="カレンダーで日を選ぶ"
          style={{
            font: "inherit",
            fontSize: inline ? "0.8em" : "var(--bf-font-lg)",
            fontWeight: inline ? "inherit" : 700,
            whiteSpace: "nowrap",
            fontVariantNumeric: "tabular-nums",
            textAlign: "center",
            minWidth: inline ? undefined : "11em",
            minHeight: inline ? inlineSize : (controlSize ?? "var(--bf-tap-min)"),
            background: "none",
            border: "none",
            color: "var(--bf-fg)",
            cursor: "pointer",
            padding: inline ? "0 2px" : "var(--bf-space-1) var(--bf-space-2)",
            textDecoration: "underline",
            textDecorationStyle: "dotted",
            textUnderlineOffset: "4px",
          }}
        >
          {shortDayLabel(date, today.slice(0, 4))}
        </button>
        <LinkTag href={nextHref} aria-label="次の日" {...buttonLinkProps("ghost", "sm")} style={arrowStyle}>
          <ChevronRight size={18} aria-hidden="true" />
        </LinkTag>
      </div>

      {}
      <Dialog
        open={pickerOpen}
        title="日を選ぶ"
        description={pickerDescription}
        onClose={() => setPickerOpen(false)}
        body={
          <div style={{ display: "grid", gap: "var(--bf-space-2)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center" }}>
              <Button variant="ghost" size="sm" aria-label="前の月" onClick={() => setMonth((m) => shiftMonth(m, -1))}>
                <ChevronLeft size={18} aria-hidden="true" />
              </Button>
              <strong style={{ textAlign: "center", fontSize: "var(--bf-font-lg)", fontVariantNumeric: "tabular-nums" }}>
                {Number(month.slice(0, 4))}年{Number(month.slice(5, 7))}月
              </strong>
              <Button variant="ghost" size="sm" aria-label="次の月" onClick={() => setMonth((m) => shiftMonth(m, 1))}>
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
              {WEEKDAYS.map((w) => (
                <span key={w} style={{ padding: "2px 0" }}>
                  {w}
                </span>
              ))}
            </div>

            <div style={{ display: "grid", gap: "2px" }}>
              {weeks.map((monday) => (
                <div key={monday} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px" }}>
                  {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => {
                    const outside = d.slice(0, 7) !== month;
                    const isToday = d === today;
                    const current = d === date;
                    const isMarked = marked.has(d);
                    const isDone = isMarked && done.has(d);
                    const state = !isMarked ? stateLabels.none : isDone ? stateLabels.done : stateLabels.open;
                    return (
                      <LinkTag
                        key={d}
                        href={hrefOfDay(d)}
                        onClick={() => setPickerOpen(false)}
                        aria-label={state ? `${shortDayLabel(d, today.slice(0, 4))} ${state}` : shortDayLabel(d, today.slice(0, 4))}
                        aria-current={current ? "date" : undefined}
                        style={{
                          padding: "var(--bf-space-2) 0",
                          textAlign: "center",
                          textDecoration: isMarked && !isDone ? "underline" : "none",
                          textUnderlineOffset: "3px",
                          fontVariantNumeric: "tabular-nums",
                          fontSize: "var(--bf-font-sm)",
                          fontWeight: isToday || current || isDone ? 700 : 400,
                          color: outside ? "var(--bf-muted-fg)" : isToday ? "var(--bf-primary)" : "var(--bf-fg)",
                          border: `1px solid ${current ? "var(--bf-primary)" : "transparent"}`,
                          borderRadius: "var(--bf-radius-md)",
                          background: current
                            ? "color-mix(in oklch, var(--bf-primary) 12%, transparent)"
                            : isDone
                              ? "color-mix(in oklch, var(--bf-success) 20%, transparent)"
                              : "transparent",
                        }}
                      >
                        {Number(d.slice(8, 10))}
                      </LinkTag>
                    );
                  })}
                </div>
              ))}
            </div>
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

/** 月のカレンダーで日を 1 つ選ぶ。`isEnabled` が false の日は押せない（薄く出す）。 */
export function DayCalendar({
  month,
  onMonthChange,
  today,
  selected,
  onPick,
  isEnabled,
  weekStartsOn = "monday",
}: {
  month: string;
  onMonthChange: (month: string) => void;
  today: string;
  selected: string | null;
  onPick: (ymd: string) => void;
  isEnabled?: (ymd: string) => boolean;
  /** 週の始まり。既定は月曜 */
  weekStartsOn?: WeekStartsOn;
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
        style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", fontSize: "var(--bf-font-xs)", color: "var(--bf-muted-fg)", textAlign: "center" }}
      >
        {weekdayHeaders(weekStartsOn).map((w) => (
          <span key={w} style={{ padding: "2px 0" }}>
            {w}
          </span>
        ))}
      </div>
      <div style={{ display: "grid", gap: "2px" }}>
        {weeks.map((monday) => (
          <div key={monday} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px" }}>
            {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => {
              const enabled = isEnabled ? isEnabled(d) : true;
              const current = d === selected;
              const outside = d.slice(0, 7) !== month;
              return (
                <button
                  key={d}
                  type="button"
                  disabled={!enabled}
                  onClick={() => onPick(d)}
                  aria-label={shortDayLabel(d, today.slice(0, 4))}
                  aria-pressed={current}
                  style={{
                    padding: "var(--bf-space-2) 0",
                    font: "inherit",
                    textAlign: "center",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: "var(--bf-font-sm)",
                    fontWeight: d === today || current ? 700 : 400,
                    color: outside ? "var(--bf-muted-fg)" : d === today ? "var(--bf-primary)" : "var(--bf-fg)",
                    border: `1px solid ${current ? "var(--bf-primary)" : "transparent"}`,
                    borderRadius: "var(--bf-radius-md)",
                    background: current ? "color-mix(in oklch, var(--bf-primary) 12%, transparent)" : "transparent",
                    cursor: enabled ? "pointer" : "default",
                    opacity: enabled ? 1 : 0.35,
                  }}
                >
                  {Number(d.slice(8, 10))}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
