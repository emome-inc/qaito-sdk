"use client";

import { useCallback, useLayoutEffect, useRef, type ChangeEvent, type CompositionEvent, type KeyboardEvent } from "react";

export type TextLimitMode = "warn" | "block";

/** 既定の数え方（字数）。 */
export const countTextLength = (text: string): number => text.length;

/**
 * `prev` から `next` への変更を、`fits` が通るように削る。
 * 入れば `next`、短くなる変更なら `next`、それ以外は足した部分を頭から入るところまで残す（何も入らなければ `prev`）。
 * `caret` は残した部分の後ろ（カーソルを置く位置・-1 は動かさない）。
 */
export function clipToFit(prev: string, next: string, fits: (text: string) => boolean): { value: string; caret: number } {
  if (next.length < prev.length || fits(next)) return { value: next, caret: -1 };
  let head = 0;
  while (head < prev.length && head < next.length && prev[head] === next[head]) head += 1;
  let tail = 0;
  while (tail < prev.length - head && tail < next.length - head && prev[prev.length - 1 - tail] === next[next.length - 1 - tail]) tail += 1;
  const before = next.slice(0, head);
  const inserted = next.slice(head, next.length - tail);
  const after = next.slice(next.length - tail);
  let lo = 0;
  let hi = inserted.length;
  while (lo < hi) {
    const k = Math.ceil((lo + hi) / 2);
    if (fits(before + inserted.slice(0, k) + after)) lo = k;
    else hi = k - 1;
  }
  if (lo > 0 && lo < inserted.length) {
    const code = inserted.charCodeAt(lo - 1);
    if (code >= 0xd800 && code <= 0xdbff) lo -= 1;
  }
  const value = before + inserted.slice(0, lo) + after;
  if (!fits(value) && value.length >= prev.length) return { value: prev, caret: head };
  return { value, caret: head + lo };
}

/** 数え方と上限で止める（`clipToFit` の数えるほう）。 */
export function clipToTextLimit(
  prev: string,
  next: string,
  max: number,
  count: (text: string) => number = countTextLength,
): { value: string; caret: number } {
  return clipToFit(prev, next, (t) => count(t) <= max);
}

type Field = HTMLInputElement | HTMLTextAreaElement;

/** 字を打つキー（変換の側が受けたキーは key が "Process" になるので、キーの場所で見る。Backspace・矢印・変換などは入れない） */
const TYPING_CODE = /^(Key[A-Z]|Digit\d|Numpad\d|Numpad(Add|Subtract|Multiply|Divide|Decimal)|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Backquote|Backslash|Comma|Period|Slash|Intl(Ro|Yen|Backslash)|Space)$/;

/** このキーで日本語の変換が始まり、かつカーソルの所にもう 1 字も入らないか（`stopImeWhenFull`） */
export function shouldStopIme(
  key: { keyCode: number; code: string; composing: boolean; modified: boolean },
  field: { value: string; start: number | null; end: number | null },
  fits: (text: string) => boolean,
): boolean {
  if (key.composing || key.modified || key.keyCode !== 229 || !TYPING_CODE.test(key.code)) return false;
  if (field.start === null || field.start !== field.end) return false;
  return !fits(`${field.value.slice(0, field.start)}あ${field.value.slice(field.start)}`);
}
/** 離したことが届かないとき（窓を移った等）に、欄を打てる形へ戻すまで */
const IME_STOP_MAX_MS = 500;

/** 値を入れ、React の onChange を起こす（変換の確定のあとに削ったとき） */
function setNativeValue(el: Field, value: string) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export function useTextLimit<E extends Field>({
  max,
  mode = "warn",
  count = countTextLength,
  fits,
  onClip,
  onFull,
  stopImeWhenFull = false,
  onChange,
  onCompositionStart,
  onCompositionEnd,
}: {
  /** 上限（`count` で数えた値）。`fits` を渡すときは要らない */
  max?: number;
  mode?: TextLimitMode;
  count?: (text: string) => number;
  /**
   * 入るかを決める（`max` と `count` より優先）。実際の折り返しで決めるときは、欄（`el`）に候補の文を入れて測ってよい
   * （測ったあと元へ戻す必要はない。hook が最後に決めた値を入れる）
   */
  fits?: (text: string, el: E) => boolean;
  /** 入る所までで切ったとき（requested = 求められた値・kept = 残した値） */
  onClip?: (info: { requested: string; kept: string }) => void;
  /** 上限で止めたとき（切った・変換を始めさせなかった）。「これ以上は入りません」の合図に使う */
  onFull?: () => void;
  /** もう 1 字も入らないときは、日本語の変換も始めない（返す onKeyDown を欄に付ける）。`fits` が `el` に文を入れて測る欄では使わない（キーを押しただけで測りの文が残る） */
  stopImeWhenFull?: boolean;
  onChange?: (e: ChangeEvent<E>) => void;
  onCompositionStart?: (e: CompositionEvent<E>) => void;
  onCompositionEnd?: (e: CompositionEvent<E>) => void;
}) {
  const active = mode === "block" && (fits !== undefined || max !== undefined);
  const elRef = useRef<E | null>(null);
  const composing = useRef(false);
  /** 最後に付いた欄（ref の付け直しと、別の欄への入れ替わりを見分ける） */
  const attached = useRef<E | null>(null);
  /** 受け付けた最後の値（変換の途中の値は入れない） */
  const last = useRef("");

  useLayoutEffect(() => {
    if (elRef.current && !composing.current) last.current = elRef.current.value;
  });

  /** 欄に付ける ref（callback）。名前を ref にしない（呼ぶ側の lint が、返す物まるごとを ref と見なす） */
  const attach = useCallback((el: E | null) => {
    elRef.current = el;
    if (el && el !== attached.current) composing.current = false;
    if (el) attached.current = el;
    if (el && !composing.current) last.current = el.value;
  }, []);

  const clip = (el: E) => {
    const next = el.value;
    const test = fits ? (t: string) => fits(t, el) : (t: string) => count(t) <= max!;
    const r = clipToFit(last.current, next, test);
    if (fits && el.value !== next) el.value = next;
    return r;
  };

  const handleChange = (e: ChangeEvent<E>) => {
    if (!active) return onChange?.(e);
    const el = e.currentTarget;
    const native = e.nativeEvent as InputEvent;
    if (composing.current || native.isComposing) return onChange?.(e);
    const requested = el.value;
    const { value, caret } = clip(el);
    if (value !== requested) {
      el.value = value;
      if (caret >= 0) el.setSelectionRange(caret, caret);
      onClip?.({ requested, kept: value });
      onFull?.();
    }
    last.current = value;
    onChange?.(e);
  };

  const handleCompositionStart = (e: CompositionEvent<E>) => {
    composing.current = true;
    onCompositionStart?.(e);
  };

  const handleCompositionEnd = (e: CompositionEvent<E>) => {
    composing.current = false;
    if (active) {
      const el = e.currentTarget;
      const requested = el.value;
      const { value, caret } = clip(el);
      last.current = value;
      if (value !== requested) {
        onClip?.({ requested, kept: value });
        onFull?.();
      }
      setNativeValue(el, value);
      if (caret >= 0) el.setSelectionRange(caret, caret);
    }
    onCompositionEnd?.(e);
  };

  /** 止めているあいだの後始末（欄を打てる形に戻す） */
  const release = useRef<(() => void) | null>(null);
  useLayoutEffect(() => () => release.current?.(), []);

  const handleKeyDown = (e: KeyboardEvent<E>) => {
    if (!active || !stopImeWhenFull) return;
    const el = e.currentTarget;
    release.current?.();
    if (el.readOnly || el.disabled) return;
    const test = fits ? (t: string) => fits(t, el) : (t: string) => count(t) <= max!;
    const key = { keyCode: e.keyCode, code: e.code, composing: composing.current || e.nativeEvent.isComposing, modified: e.ctrlKey || e.metaKey || e.altKey };
    if (!shouldStopIme(key, { value: el.value, start: el.selectionStart, end: el.selectionEnd }, test)) return;
    el.readOnly = true;
    const done = () => {
      el.readOnly = false;
      window.clearTimeout(timer);
      window.removeEventListener("keyup", done, true);
      el.removeEventListener("blur", done);
      release.current = null;
    };
    const timer = window.setTimeout(done, IME_STOP_MAX_MS);
    window.addEventListener("keyup", done, true);
    el.addEventListener("blur", done);
    release.current = done;
    onFull?.();
  };

  return {
    attach,
    onKeyDown: handleKeyDown,
    onChange: handleChange,
    onCompositionStart: handleCompositionStart,
    onCompositionEnd: handleCompositionEnd,
  };
}
