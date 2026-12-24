"use client";

import { useState, type KeyboardEvent, type MouseEvent } from "react";

export function ToggleSwitch({
  name,
  label,
  defaultChecked = false,
  checked: controlled,
  onChange,
  onLabel = "ON",
  offLabel = "OFF",
  disabled = false,
  variant = "row",
  className,
  onClick,
  onKeyDown,
  "aria-disabled": ariaDisabled,
  "aria-describedby": ariaDescribedBy,
}: {
  name?: string;
  label: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  onLabel?: string;
  offLabel?: string;
  disabled?: boolean;
  variant?: "row" | "bare";
  /**
   * 押せない理由で包む部品（GatedHint）が足す属性。中の <button> へ渡す（任意・足すだけ）。
   * aria-disabled のときは押しても切り替わらない（フォーカスはできる・aria-describedby の理由が読み上げに出る）
   */
  className?: string;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
  "aria-disabled"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}) {
  const isControlled = controlled !== undefined;
  const [internal, setInternal] = useState(defaultChecked);
  const checked = isControlled ? controlled : internal;

  const locked = ariaDisabled === true || ariaDisabled === "true";

  function toggle(e: MouseEvent<HTMLButtonElement>) {
    onClick?.(e);
    if (disabled || locked || e.defaultPrevented) return;
    const next = !checked;
    if (!isControlled) setInternal(next);
    onChange?.(next);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      aria-disabled={locked ? "true" : undefined}
      aria-describedby={ariaDescribedBy || undefined}
      className={[variant === "bare" ? "bf-switch bf-switch--bare" : "bf-switch", className].filter(Boolean).join(" ")}
      onClick={toggle}
      onKeyDown={onKeyDown}
    >
      {name && <input type="hidden" name={name} value={checked ? "true" : "false"} />}
      {variant !== "bare" && (
        <span className="bf-switch__label" aria-hidden="true">
          {label}
        </span>
      )}
      <span className="bf-switch__state">
        <span className="bf-switch__statetext" aria-hidden="true">
          {checked ? onLabel : offLabel}
        </span>
        <span className="bf-switch__track" aria-hidden="true">
          <span className="bf-switch__thumb" />
        </span>
      </span>
    </button>
  );
}
