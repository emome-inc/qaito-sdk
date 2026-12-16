"use client";

import type { ReactNode } from "react";

export type ToggleChipOption = {
  value: string;
  label: ReactNode;
  /** 名前の横に出す件数 */
  count?: number;
  /** 読み上げの名前（label が短い字のときに足す。例: 「火」→「火曜日で絞り込み」） */
  ariaLabel?: string;
  /**
   * 選んだまま外せない札（`multiple` のときに使う。例: マイジョブ報告の投稿先の、報告の事業所）。いつも選んでいる形で出し、
   * 押しても変わらない（`value` に入っていなくても選んでいる形で出す・onChange では呼び出し側が持つ値を変えない）。
   * 押せない理由は呼び出し側が札の外に書く
   */
  locked?: boolean;
};

export function ToggleChips({
  options,
  value,
  onChange,
  multiple = false,
  label,
  size = "md",
  className,
}: {
  options: ToggleChipOption[];
  /** 選んでいる札の value（1 つだけのときも配列） */
  value: string[];
  onChange: (value: string[]) => void;
  /** いくつでも選べる（無ければ 1 つだけ） */
  multiple?: boolean;
  /** グループの読み上げ名 */
  label: string;
  size?: "md" | "sm";
  className?: string;
}) {
  const toggle = (next: string) => {
    const on = value.includes(next);
    if (multiple) onChange(on ? value.filter((v) => v !== next) : [...value, next]);
    else onChange(on ? [] : [next]);
  };
  return (
    <div className={["bf-chips", className].filter(Boolean).join(" ")} data-size={size} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="bf-chips__btn"
          aria-pressed={option.locked || value.includes(option.value)}
          aria-disabled={option.locked || undefined}
          data-locked={option.locked ? "" : undefined}
          aria-label={option.ariaLabel ? `${option.ariaLabel}${option.count !== undefined ? `（${option.count}件）` : ""}` : undefined}
          onClick={() => {
            if (!option.locked) toggle(option.value);
          }}
        >
          <span className="bf-chips__face">
            {option.label}
            {option.count !== undefined && <span className="bf-chips__count">{option.count}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
