"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type TextareaHTMLAttributes,
} from "react";
import { CharCount } from "./CharCount";
import { countTextLength, useTextLimit, type TextLimitMode } from "./use-text-limit";

export type TextareaAutosizeProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "rows"
> & {
  /** 最低表示行数（初期高さ）。既定 3 */
  minRows?: number;
  /** これを超えたらスクロール。既定 12 */
  maxRows?: number;
  /** 文字数の上限。渡すと欄の下に今の字数と上限を出す */
  maxChars?: number;
  /** 上限を超えたとき。"warn"（既定）は赤くするだけ・"block" は上限を超える入力を受け付けない */
  limit?: TextLimitMode;
  /** 数え方（既定は字数）。字を足しても減らない数え方にする（例: 改行を行として数える） */
  countChars?: (text: string) => number;
  /** 欄の下の数の単位（既定「字」） */
  countUnit?: string;
};

/** `field-sizing: content` が使えるか（使えれば JS 計測は不要） */
function supportsFieldSizing(): boolean {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("field-sizing", "content")
  );
}

export function TextareaAutosize({
  className,
  minRows = 3,
  maxRows = 12,
  style,
  onInput,
  onChange,
  onCompositionStart,
  onCompositionEnd,
  value,
  defaultValue,
  maxChars,
  limit,
  countChars = countTextLength,
  countUnit,
  ...rest
}: TextareaAutosizeProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const countId = useId();
  const [typed, setTyped] = useState(() => String(defaultValue ?? ""));
  const length = countChars(value !== undefined ? String(value) : typed);
  const over = maxChars !== undefined && length > maxChars;
  const limited = useTextLimit<HTMLTextAreaElement>({
    max: maxChars,
    mode: limit,
    count: countChars,
    onChange: (e) => {
      if (maxChars !== undefined && value === undefined) setTyped(e.currentTarget.value);
      onChange?.(e);
    },
    onCompositionStart,
    onCompositionEnd,
  });
  const setRef = useCallback(
    (el: HTMLTextAreaElement | null) => {
      ref.current = el;
      limited.attach(el);
    },
    [limited.attach],
  );

  const resize = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (supportsFieldSizing()) return;

    const cs = getComputedStyle(el);
    const borderAdjust =
      cs.boxSizing === "border-box"
        ? (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0)
        : 0;

    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + borderAdjust}px`;
  }, []);

  useEffect(() => {
    resize();
  }, [resize, value, defaultValue]);

  const textarea = (
    <textarea
      ref={setRef}
      rows={minRows}
      data-autosize="true"
      className={`bf-textarea${className ? ` ${className}` : ""}`}
      style={
        {
          "--bf-ta-min-rows": String(minRows),
          "--bf-ta-max-rows": String(maxRows),
          ...style,
        } as CSSProperties
      }
      value={value}
      defaultValue={defaultValue}
      onInput={(e) => {
        resize();
        onInput?.(e);
      }}
      onChange={limited.onChange}
      onCompositionStart={limited.onCompositionStart}
      onCompositionEnd={limited.onCompositionEnd}
      {...rest}
      {...(maxChars !== undefined
        ? {
            "aria-describedby": [rest["aria-describedby"], countId].filter(Boolean).join(" "),
            ...(over ? { "aria-invalid": true } : {}),
          }
        : {})}
    />
  );
  if (maxChars === undefined) return textarea;
  return (
    <>
      {textarea}
      <CharCount id={countId} count={length} max={maxChars} unit={countUnit} />
    </>
  );
}
