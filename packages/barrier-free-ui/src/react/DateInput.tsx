"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { WEEKDAY_JA, addDays, parseYmd, todayLocal, weekdayOf, ymd } from "./date-ymd";
import { dateInputLabel, dateInputText, readDateInput } from "./date-input-parse";

/** 欄を離れたときの知らせ（色だけにしない） */
export function dateInputProblem(text: string, range: { min?: string; max?: string } = {}): string | null {
  const r = readDateInput(text);
  switch (r.kind) {
    case "empty":
      return null;
    case "era":
      return "西暦で入れてください（例 1957/3/23）";
    case "impossible":
      return `${r.y}年${r.m}月${r.d}日はありません`;
    case "unreadable":
      return "日付として読めません（例 1957/3/23）";
    case "ok":
      if (range.min && r.value < range.min) return `${dateInputLabel(range.min)}より前の日は入れられません`;
      if (range.max && r.value > range.max) return `${dateInputLabel(range.max)}より後の日は入れられません`;
      return null;
  }
}

/**
 * 字を打ったときに出す値。読めて範囲の中の日 = その日・字が空 = ""・読めない / 範囲の外 = null（出さない＝前の値のまま。送りは検証の印で止める）
 */
export function dateInputNextValue(text: string, range: { min?: string; max?: string } = {}): string | null {
  const r = readDateInput(text);
  if (r.kind === "empty") return "";
  return valueOf(text, range.min, range.max) || null;
}

/** 打った字から、値にしてよい日（読めて範囲の中）。それ以外は "" */
function valueOf(text: string, min?: string, max?: string): string {
  const r = readDateInput(text);
  if (r.kind !== "ok") return "";
  if ((min && r.value < min) || (max && r.value > max)) return "";
  return r.value;
}

export function DateInput({
  name,
  value: controlled,
  defaultValue,
  onChange,
  minYear,
  maxYear = new Date().getFullYear() + 10,
  min,
  max,
  ariaLabel = "日付",
  placeholder = "例 1957/3/23",
  disabled = false,
  id,
  describedBy,
  invalid = false,
}: {
  name?: string;
  value?: string;
  defaultValue?: string;
  /** 読めた日（YYYY-MM-DD）。字を全部消したら ""（読めない字の間は呼ばない＝前の値のまま） */
  onChange?: (value: string) => void;
  /** 暦の年の選びの下限（既定は maxYear の 120 年前） */
  minYear?: number;
  /** 暦の年の選びの上限（既定は 10 年先。生年月日は今年まで） */
  maxYear?: number;
  /** 入れてよい最も古い日（YYYY-MM-DD・年 4 桁・月日 2 桁。文字の並びで比べる）。暦でも選べない */
  min?: string;
  /** 入れてよい最も新しい日（YYYY-MM-DD・年 4 桁・月日 2 桁・未来を選ばせない欄は今日）。暦でも選べない */
  max?: string;
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  /** 欄の id（Field の render-prop の id を渡すとラベルが結び付く） */
  id?: string;
  /** Field の render-prop の describedBy（ヒント・エラーの読み上げ） */
  describedBy?: string;
  /** Field の render-prop の invalid（Field のエラーがあるとき） */
  invalid?: boolean;
}) {
  const isControlled = controlled !== undefined;
  const initial = controlled ?? defaultValue ?? "";
  const [text, setText] = useState(() => dateInputText(initial));
  const [internal, setInternal] = useState(initial);
  const value = isControlled ? controlled : internal;
  const [problem, setProblem] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(value || todayLocal());
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const autoId = useId();
  const baseId = id ?? autoId;
  const readId = `${baseId}-read`;

  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (value !== valueOf(text, min, max) && !(value === "" && readDateInput(text).kind === "empty")) {
      setText(dateInputText(value));
      setProblem(null);
    }
  }

  function emit(next: string) {
    if (next === value) return;
    if (!isControlled) setInternal(next);
    setSeen(next);
    onChange?.(next);
  }

  function onType(t: string) {
    setText(t);
    setProblem(null);
    const v = dateInputNextValue(t, { min, max });
    if (v) setCursor(v);
    if (v !== null) emit(v);
  }

  useEffect(() => {
    inputRef.current?.setCustomValidity(dateInputProblem(text, { min, max }) ?? "");
  }, [text, min, max]);

  const [up, setUp] = useState(false);
  const [shiftX, setShiftX] = useState(0);
  useLayoutEffect(() => {
    if (!open) {
      setUp(false);
      setShiftX(0);
      return;
    }
    const root = rootRef.current;
    const panel = panelRef.current;
    if (!root || !panel) return;
    const rect = root.getBoundingClientRect();
    const need = panel.offsetHeight + 8;
    const below = window.innerHeight - rect.bottom;
    setUp(need > below && rect.top >= need);
    const margin = 8;
    const right = rect.left + panel.offsetWidth;
    let shift = Math.min(0, window.innerWidth - margin - right);
    if (rect.left + shift < margin) shift = margin - rect.left;
    setShiftX(shift);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const focusDayRef = useRef(false);
  useEffect(() => {
    if (!open || !focusDayRef.current) return;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-ymd="${cursor}"]`)?.focus();
  }, [open, cursor]);

  function openPanel() {
    if (disabled) return;
    setCursor(value || valueOf(text) || clampToRange(todayLocal()));
    focusDayRef.current = true;
    setOpen(true);
  }

  function clampToRange(v: string): string {
    if (min && v < min) return min;
    if (max && v > max) return max;
    return v;
  }

  function choose(v: string) {
    if ((min && v < min) || (max && v > max)) return;
    setText(dateInputText(v));
    setProblem(null);
    emit(v);
    setOpen(false);
    inputRef.current?.focus();
  }

  function onGridKey(e: KeyboardEvent<HTMLDivElement>) {
    const move: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in move) {
      e.preventDefault();
      focusDayRef.current = true;
      setCursor((c) => clampToRange(addDays(c, move[e.key]!)));
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      focusDayRef.current = true;
      setCursor((c) => clampToRange(monthShifted(c, e.key === "PageUp" ? -1 : 1)));
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      inputRef.current?.focus();
    }
  }

  function onPanelKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      inputRef.current?.focus();
    }
  }

  const c = parseYmd(cursor) ?? parseYmd(todayLocal())!;
  const first = ymd(c.y, c.m, 1);
  const start = addDays(first, -weekdayOf(first));
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const today = todayLocal();
  const topYear = Math.max(maxYear, c.y);
  const lowYear = Math.min(minYear ?? maxYear - 120, c.y);
  const years = Array.from({ length: topYear - lowYear + 1 }, (_, i) => topYear - i);
  const setYearMonth = (y: number, m: number) => {
    focusDayRef.current = false;
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    setCursor(ymd(y, m, Math.min(c.d, last)));
  };
  const read = readDateInput(text);
  const readLabel = read.kind === "ok" && !problem && valueOf(text, min, max) ? dateInputLabel(read.value) : "";
  const showProblem = problem !== null;
  const describe = [describedBy, readId].filter(Boolean).join(" ");

  return (
    <div className="bf-dateinput" ref={rootRef}>
      {name && <input type="hidden" name={name} value={value} />}
      <div className="bf-dateinput__box">
        <input
          ref={inputRef}
          id={baseId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          className="bf-input bf-dateinput__input"
          value={text}
          placeholder={placeholder}
          aria-label={id ? undefined : ariaLabel}
          aria-describedby={describe || undefined}
          aria-invalid={invalid || showProblem || undefined}
          disabled={disabled}
          onChange={(e) => onType(e.target.value)}
          onBlur={() => setProblem(dateInputProblem(text, { min, max }))}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && e.altKey) {
              e.preventDefault();
              openPanel();
            }
          }}
        />
        <button
          type="button"
          className="bf-dateinput__open"
          aria-label={`${ariaLabel}を暦から選ぶ`}
          aria-haspopup="dialog"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => (open ? setOpen(false) : openPanel())}
        >
          <CalendarDays aria-hidden="true" />
        </button>
      </div>
      {}
      <p className="bf-dateinput__read" id={readId} aria-live="polite" data-problem={showProblem || undefined}>
        {showProblem ? problem : readLabel}
      </p>
      {open && (
        <div
          ref={panelRef}
          className="bf-datefield__panel bf-dateinput__panel"
          data-placement={up ? "up" : undefined}
          role="dialog"
          aria-label={ariaLabel}
          onKeyDown={onPanelKey}
          style={shiftX ? { insetInlineStart: shiftX } : undefined}
        >
          <div className="bf-datefield__head bf-dateinput__head">
            <select
              className="bf-dateinput__select"
              aria-label="年"
              value={c.y}
              onChange={(e) => setYearMonth(Number(e.target.value), c.m)}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}年
                </option>
              ))}
            </select>
            <select className="bf-dateinput__select" aria-label="月" value={c.m} onChange={(e) => setYearMonth(c.y, Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {m}月
                </option>
              ))}
            </select>
            <span className="bf-dateinput__spacer" />
            <button type="button" className="bf-datefield__nav" aria-label="前の月" onClick={() => setYearMonth(...prevMonth(c.y, c.m))}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <button type="button" className="bf-datefield__nav" aria-label="次の月" onClick={() => setYearMonth(...nextMonth(c.y, c.m))}>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
          <span className="bf-sr-only" id={`${baseId}-month`} aria-live="polite">
            {`${c.y}年${c.m}月`}
          </span>
          <div className="bf-datefield__grid" role="grid" aria-labelledby={`${baseId}-month`} ref={gridRef} onKeyDown={onGridKey}>
            <div className="bf-datefield__row" role="row">
              {WEEKDAY_JA.map((w) => (
                <span key={w} role="columnheader" className="bf-datefield__dow">
                  {w}
                </span>
              ))}
            </div>
            {Array.from({ length: 6 }, (_, r) => (
              <div key={r} className="bf-datefield__row" role="row">
                {days.slice(r * 7, r * 7 + 7).map((d) => {
                  const p = parseYmd(d)!;
                  const out = Boolean((min && d < min) || (max && d > max));
                  return (
                    <span key={d} role="gridcell" aria-selected={d === value}>
                      <button
                        type="button"
                        className="bf-datefield__day"
                        data-ymd={d}
                        data-outside={p.m !== c.m || undefined}
                        data-today={d === today || undefined}
                        data-selected={d === value || undefined}
                        tabIndex={d === cursor ? 0 : -1}
                        aria-label={dateInputLabel(d)}
                        disabled={out}
                        onClick={() => choose(d)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            choose(d);
                          }
                        }}
                      >
                        {p.d}
                      </button>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function prevMonth(y: number, m: number): [number, number] {
  return m === 1 ? [y - 1, 12] : [y, m - 1];
}
function nextMonth(y: number, m: number): [number, number] {
  return m === 12 ? [y + 1, 1] : [y, m + 1];
}
function monthShifted(v: string, delta: number): string {
  const p = parseYmd(v)!;
  const t = new Date(Date.UTC(p.y, p.m - 1 + delta, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, Math.min(p.d, last));
}
