import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { TextareaAutosize } from "./TextareaAutosize";
import { LimitedInput, LimitedTextarea } from "./LimitedField";
import type { TextLimitMode } from "./use-text-limit";

/**
 * 上限のある欄（Input・Textarea 共通）。`maxChars` を渡すと欄の下に今の数と上限を出す。
 * `limit="block"` で上限を超える入力を受け付けない（変換の途中は見せる・確定と貼り付けは上限まで頭から残す・
 * 上限を超えた古い値は短くなる変更だけ）。既定の "warn" は赤くするだけで入力は止めない
 */
type TextLimitOptions = {
  maxChars?: number;
  limit?: TextLimitMode;
  /** 数え方（既定は字数）。字を足しても減らない数え方にする（例: 改行を行として数える） */
  countChars?: (text: string) => number;
  /** 欄の下の数の単位（既定「字」） */
  countUnit?: string;
};

export function Input({
  className,
  maxChars,
  limit,
  countChars,
  countUnit,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & TextLimitOptions) {
  if (maxChars !== undefined) {
    return <LimitedInput className={className} maxChars={maxChars} limit={limit} countChars={countChars} countUnit={countUnit} {...rest} />;
  }
  return (
    <input className={`bf-input${className ? ` ${className}` : ""}`} {...rest} />
  );
}

export function Textarea({
  className,
  rows = 4,
  autosize = false,
  minRows,
  maxRows,
  maxChars,
  limit,
  countChars,
  countUnit,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & Omit<TextLimitOptions, "maxChars"> & {
  /**
   * 入力量に応じて高さを伸ばす（既定 false = 従来どおり固定 rows + 手動リサイズ）。
   * 自由記述（記録の特記事項・申し送り等）は true にする。
   */
  autosize?: boolean;
  /** autosize 時の最低行数。既定は rows */
  minRows?: number;
  /** autosize 時の最大行数（超えたらスクロール）。既定 12 */
  maxRows?: number;
  /** 文字数の上限（欄の下に字数を出す）。`limit`・`countChars`・`countUnit` は上の TextLimitOptions */
  maxChars?: number;
}) {
  if (autosize) {
    return (
      <TextareaAutosize
        className={className}
        minRows={minRows ?? rows}
        maxRows={maxRows}
        maxChars={maxChars}
        limit={limit}
        countChars={countChars}
        countUnit={countUnit}
        {...rest}
      />
    );
  }
  if (maxChars !== undefined) {
    return (
      <LimitedTextarea
        className={className}
        rows={rows}
        maxChars={maxChars}
        limit={limit}
        countChars={countChars}
        countUnit={countUnit}
        {...rest}
      />
    );
  }
  return (
    <textarea
      rows={rows}
      className={`bf-textarea${className ? ` ${className}` : ""}`}
      {...rest}
    />
  );
}

export function SearchInput({
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="bf-search">
      <svg
        className="bf-search__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <Input type="search" className={className} {...rest} />
    </div>
  );
}
