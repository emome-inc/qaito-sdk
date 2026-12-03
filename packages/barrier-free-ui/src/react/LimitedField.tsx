"use client";

import { useId, useState, type ChangeEvent, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { CharCount } from "./CharCount";
import { countTextLength, useTextLimit, type TextLimitMode } from "./use-text-limit";

export type TextLimitProps = {
  /** 上限。欄の下に今の数と上限を出す */
  maxChars: number;
  /** 上限を超えたとき。"warn"（既定）は赤くするだけ・"block" は上限を超える入力を受け付けない */
  limit?: TextLimitMode;
  /** 数え方（既定は字数）。字を足しても減らない数え方にする */
  countChars?: (text: string) => number;
  /** 欄の下の数の単位（既定「字」） */
  countUnit?: string;
};

/** 今の値（制御・未制御の両方）。未制御の欄は DOM の値を数える */
function textOf(value: unknown, fallback: string): string {
  return value !== undefined && value !== null ? String(value) : fallback;
}

export function LimitedInput({
  className,
  maxChars,
  limit,
  countChars = countTextLength,
  countUnit,
  onChange,
  onCompositionStart,
  onCompositionEnd,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & TextLimitProps) {
  const countId = useId();
  const [typed, setTyped] = useState(() => String(rest.defaultValue ?? ""));
  const limited = useTextLimit<HTMLInputElement>({
    max: maxChars,
    mode: limit,
    count: countChars,
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      if (rest.value === undefined) setTyped(e.currentTarget.value);
      onChange?.(e);
    },
    onCompositionStart,
    onCompositionEnd,
  });
  const count = countChars(textOf(rest.value, typed));
  const over = count > maxChars;
  return (
    <>
      <input
        ref={limited.attach}
        className={`bf-input${className ? ` ${className}` : ""}`}
        {...rest}
        onChange={limited.onChange}
        onCompositionStart={limited.onCompositionStart}
        onCompositionEnd={limited.onCompositionEnd}
        aria-describedby={[rest["aria-describedby"], countId].filter(Boolean).join(" ")}
        {...(over ? { "aria-invalid": true } : {})}
      />
      <CharCount id={countId} count={count} max={maxChars} unit={countUnit} />
    </>
  );
}

export function LimitedTextarea({
  className,
  rows = 4,
  maxChars,
  limit,
  countChars = countTextLength,
  countUnit,
  onChange,
  onCompositionStart,
  onCompositionEnd,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & TextLimitProps) {
  const countId = useId();
  const [typed, setTyped] = useState(() => String(rest.defaultValue ?? ""));
  const limited = useTextLimit<HTMLTextAreaElement>({
    max: maxChars,
    mode: limit,
    count: countChars,
    onChange: (e: ChangeEvent<HTMLTextAreaElement>) => {
      if (rest.value === undefined) setTyped(e.currentTarget.value);
      onChange?.(e);
    },
    onCompositionStart,
    onCompositionEnd,
  });
  const count = countChars(textOf(rest.value, typed));
  const over = count > maxChars;
  return (
    <>
      <textarea
        ref={limited.attach}
        rows={rows}
        className={`bf-textarea${className ? ` ${className}` : ""}`}
        {...rest}
        onChange={limited.onChange}
        onCompositionStart={limited.onCompositionStart}
        onCompositionEnd={limited.onCompositionEnd}
        aria-describedby={[rest["aria-describedby"], countId].filter(Boolean).join(" ")}
        {...(over ? { "aria-invalid": true } : {})}
      />
      <CharCount id={countId} count={count} max={maxChars} unit={countUnit} />
    </>
  );
}
