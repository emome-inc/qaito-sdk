"use client";

import { useState, type ElementType, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, buttonLinkProps } from "./Button";
import { Dialog } from "./Dialog";
import { InfoHint } from "./InfoHint";
import { shiftMonth } from "./period-dates";

export type MonthPanelProps = {
  /** 月の名前（「2026年9月」）。 */
  label: string;
  /** いま出している月（YYYY-MM）。カレンダーの現在地。 */
  month: string;
  /** 今日（JST・YYYY-MM-DD）。カレンダーで「今月」を太字にするのに使う。 */
  today: string;
  /** 前後の月の行き先。`onMonthChange` が無いときに省くと、その矢印は押せない形になる（今月より先が無い画面など） */
  prevHref?: string;
  nextHref?: string;
  /**
   * 任意の月へのリンクの型紙。`month=` の値が `__MONTH__` になっているので、
   * 行きたい月で差し替えて使う（関数は Server Component から渡せないため文字列で受ける）。
   */
  monthHrefTemplate?: string;
  /** リンクの代わりに月を受け取る（ブラウザの部品から渡すとき）。渡すと前後の矢印と 12 か月はボタンになる。 */
  onMonthChange?: (month: string) => void;
  /** 名前の横の「i」（範囲・区切りの意味など）。無ければ出さない。 */
  hint?: { id: string; label: string; content: ReactNode };
  /** 名前の下の区切りの切り替え（枠いっぱいに等分）。無ければ出さない。 */
  spans?: { label: string; items: readonly { label: string; href: string; active: boolean }[] };
  /** 枠の読み上げの名前。 */
  ariaLabel?: string;
  prevLabel?: string;
  nextLabel?: string;
  /** カレンダーの説明（どこへ移るか）。 */
  pickerDescription?: string;
  /**
   * 前後の矢印を包む（省略可）。名前の吹き出し（.bf-tooltip）を添えたい画面が渡す。
   * 受け取るのは矢印の部品と、その読み上げの名前（prevLabel / nextLabel）。渡さなければ矢印をそのまま出す。
   */
  stepWrap?: (control: ReactNode, label: string) => ReactNode;
  /**
   * 見せ方。`panel`（既定）= 枠の中に置く形。`inline` = 帯の中に置く小さめの形（矢印と名前は 32px・
   * 名前は周りの字の 0.8 倍・太さは周りのまま）。動きは同じ
   */
  variant?: "panel" | "inline";
  /** inline のときの矢印と名前の高さ（px・既定 32） */
  inlineSize?: number;
  /** panel（既定）のときの矢印と名前の高さ（px）。省くと押せる面の 44px。見た目は panel のまま大きさだけ詰めたい置き場が渡す */
  controlSize?: number;
  /** 選べる月か（YYYY-MM）。false の月は薄く出して押せず、矢印もその先へは進まない。省略すると全部選べる */
  isEnabled?: (month: string) => boolean;
  /** 全体を押せなくする（保存中など）。 */
  disabled?: boolean;
  /** 移動に使う部品（Next の `Link` など）。既定は `<a>`（押すと画面全体を読み直す） */
  linkAs?: ElementType;
};

export function MonthPanel({
  label,
  month,
  today,
  prevHref,
  nextHref,
  monthHrefTemplate,
  onMonthChange,
  hint,
  spans,
  ariaLabel = "表示する月",
  prevLabel = "前の月",
  nextLabel = "次の月",
  pickerDescription = "月を押すと、その月に移ります。",
  stepWrap,
  variant = "panel",
  inlineSize = 32,
  controlSize,
  isEnabled,
  disabled = false,
  linkAs: LinkTag = "a",
}: MonthPanelProps) {
  const inline = variant === "inline";
  const stepSize = inline ? inlineSize : controlSize;
  const arrowStyle = stepSize ? { minHeight: stepSize, minWidth: stepSize, height: stepSize, paddingInline: 0, justifyContent: "center" } : undefined;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerHost, setPickerHost] = useState<Element | null>(null);
  const [year, setYear] = useState(() => Number(month.slice(0, 4)));
  const shifted = (n: number) => shiftMonth(month, n);
  const step = (n: number, label: string, icon: ReactNode) => {
    const control = stepControl(n, label, icon);
    return stepWrap ? stepWrap(control, label) : control;
  };
  const enabled = (ym: string) => !disabled && (isEnabled ? isEnabled(ym) : true);
  const stepControl = (n: number, label: string, icon: ReactNode) => {
    const href = n < 0 ? prevHref : nextHref;
    const canStep = enabled(shifted(n));
    return !onMonthChange && href && canStep ? (
      <LinkTag href={href} aria-label={label} {...buttonLinkProps("ghost", "sm")} style={arrowStyle}>
        {icon}
      </LinkTag>
    ) : (
      <Button variant="ghost" size="sm" aria-label={label} disabled={!onMonthChange || !canStep} onClick={() => onMonthChange?.(shifted(n))} style={arrowStyle}>
        {icon}
      </Button>
    );
  };
  const segment = (href: string, text: string, active: boolean) => (
    <LinkTag
      key={href}
      href={href}
      aria-current={active ? "page" : undefined}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "var(--bf-control-h-sm)",
        padding: "0 var(--bf-space-2)",
        fontSize: "var(--bf-font-xs)",
        fontWeight: active ? 700 : 400,
        color: active ? "var(--bf-primary)" : "var(--bf-muted-fg)",
        background: active ? "color-mix(in oklch, var(--bf-primary) 12%, transparent)" : "transparent",
        textDecoration: "none",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </LinkTag>
  );

  const picker = (
    <Dialog
      open={pickerOpen}
      title="月を選ぶ"
      description={pickerDescription}
      onClose={() => setPickerOpen(false)}
      body={
        <div style={{ display: "grid", gap: "var(--bf-space-3)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center" }}>
            <Button variant="ghost" size="sm" aria-label="前の年" onClick={() => setYear((y) => y - 1)}>
              <ChevronLeft size={18} aria-hidden="true" />
            </Button>
            <strong
              style={{
                textAlign: "center",
                fontSize: "var(--bf-font-lg)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {year}年
            </strong>
            <Button variant="ghost" size="sm" aria-label="次の年" onClick={() => setYear((y) => y + 1)}>
              <ChevronRight size={18} aria-hidden="true" />
            </Button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "var(--bf-space-2)" }}>
            {Array.from({ length: 12 }, (_, i) => {
              const ym = `${year}-${String(i + 1).padStart(2, "0")}`;
              const current = ym === month;
              const isThisMonth = ym === today.slice(0, 7);
              const selectable = isEnabled ? isEnabled(ym) : true;
              const cellLabel = `${year}年${i + 1}月${isThisMonth ? "（今月）" : ""}`;
              const cellStyle = {
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "var(--bf-tap-min)",
                borderRadius: "var(--bf-radius-sm)",
                border: "var(--bf-border-w) solid var(--bf-border)",
                background: current ? "var(--bf-primary)" : "var(--bf-bg)",
                color: current ? "var(--bf-primary-fg)" : "var(--bf-fg)",
                fontWeight: current || isThisMonth ? 700 : 400,
                fontVariantNumeric: "tabular-nums",
                textDecoration: "none",
                opacity: selectable ? 1 : 0.35,
              } as const;
              return onMonthChange ? (
                <button
                  key={ym}
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    onMonthChange(ym);
                  }}
                  aria-label={cellLabel}
                  aria-pressed={current}
                  disabled={!selectable}
                  style={{ ...cellStyle, fontFamily: "inherit", fontSize: "inherit", cursor: selectable ? "pointer" : "default" }}
                >
                  {i + 1}月
                </button>
              ) : !selectable ? (
                <span key={ym} aria-label={cellLabel} aria-disabled="true" style={cellStyle}>
                  {i + 1}月
                </span>
              ) : (
                <LinkTag
                  key={ym}
                  href={(monthHrefTemplate ?? "").replace("__MONTH__", ym)}
                  onClick={() => setPickerOpen(false)}
                  aria-label={cellLabel}
                  aria-current={current ? "page" : undefined}
                  style={cellStyle}
                >
                  {i + 1}月
                </LinkTag>
              );
            })}
          </div>
        </div>
      }
    >
      <Button variant="ghost" onClick={() => setPickerOpen(false)}>
        閉じる
      </Button>
    </Dialog>
  );

  return (
    <nav aria-label={ariaLabel} style={inline ? { display: "inline-flex", alignItems: "center" } : { display: "grid", gap: "var(--bf-space-2)", alignContent: "start" }}>
      <div style={{ display: inline ? "inline-flex" : "flex", alignItems: "center", flexWrap: inline ? "nowrap" : "wrap", gap: inline ? 2 : "var(--bf-space-1)" }}>
        {step(-1, prevLabel, <ChevronLeft size={18} aria-hidden="true" />)}
        <span style={{ display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" }}>
          {}
          <button
            type="button"
            onClick={(e) => {
              setPickerHost(e.currentTarget.closest(".bf-switchbar") ? e.currentTarget.closest(".bf-root") : null);
              setYear(Number(month.slice(0, 4)));
              setPickerOpen(true);
            }}
            aria-haspopup="dialog"
            disabled={disabled}
            title="カレンダーで月を選ぶ"
            style={{
              font: "inherit",
              fontSize: inline ? "0.8em" : "var(--bf-font-lg)",
              fontWeight: inline ? "inherit" : 700,
              fontVariantNumeric: "tabular-nums",
              minHeight: inline ? inlineSize : (controlSize ?? "var(--bf-tap-min)"),
              background: "none",
              border: "none",
              color: "var(--bf-fg)",
              cursor: disabled ? "default" : "pointer",
              opacity: disabled ? 0.5 : 1,
              padding: inline ? "0 2px" : "var(--bf-space-1) var(--bf-space-1)",
              textDecoration: "underline",
              textDecorationStyle: "dotted",
              textUnderlineOffset: "4px",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </button>
          {hint && <InfoHint id={hint.id} label={hint.label} hint={hint.content} />}
        </span>
        {step(1, nextLabel, <ChevronRight size={18} aria-hidden="true" />)}
      </div>
      {spans && (
        <div
          role="group"
          aria-label={spans.label}
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${spans.items.length}, 1fr)`,
            border: "var(--bf-border-w) solid var(--bf-border)",
            borderRadius: "var(--bf-radius-sm)",
            overflow: "hidden",
          }}
        >
          {spans.items.map((s) => segment(s.href, s.label, s.active))}
        </div>
      )}

      {pickerHost ? createPortal(picker, pickerHost) : picker}
    </nav>
  );
}
