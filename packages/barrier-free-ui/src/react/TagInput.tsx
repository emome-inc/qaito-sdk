"use client";

import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { X } from "lucide-react";

export function TagInput({
  name,
  defaultValue = [],
  value: controlled,
  onChange,
  presets,
  presetLimit,
  presetsWhen = "always",
  placeholder = "入力して Enter",
  ariaLabel,
  disabled = false,
}: {
  name?: string;
  defaultValue?: string[];
  value?: string[];
  onChange?: (tags: string[]) => void;
  /** ワンタップ追加できる候補。未追加のものだけ「+ 候補」として表示される。 */
  presets?: string[];
  /** 候補を一度に出す数（省くと全部）。打った字で絞り、〔候補をすべて見る〕で全部を開ける */
  presetLimit?: number;
  /** 候補を出す時（"always" = いつも〔既定〕・"focus" = その欄に入っている間だけ） */
  presetsWhen?: "always" | "focus";
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const isControlled = controlled !== undefined;
  const [internal, setInternal] = useState<string[]>(defaultValue);
  const tags = isControlled ? controlled : internal;
  const [draft, setDraft] = useState("");
  const [showAll, setShowAll] = useState(false);

  function commit(next: string[]) {
    if (!isControlled) setInternal(next);
    onChange?.(next);
  }
  function add(v: string) {
    if (disabled) return;
    const t = v.trim();
    if (t && !tags.includes(t)) commit([...tags, t]);
    setDraft("");
  }
  function remove(t: string) {
    if (disabled) return;
    commit(tags.filter((x) => x !== t));
  }
  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
    } else if (e.key === "Backspace" && !draft && tags.length) {
      remove(tags[tags.length - 1]);
    }
  }

  const keepFocus = presetsWhen === "focus" ? (e: MouseEvent<HTMLButtonElement>) => e.preventDefault() : undefined;
  const notAdded = (presets ?? []).filter((p) => !tags.includes(p));
  const query = draft.trim();
  const matched = presetLimit !== undefined && query !== "" ? notAdded.filter((p) => p.includes(query)) : notAdded;
  const limited = presetLimit !== undefined && !showAll && query === "" && matched.length > presetLimit;
  const availablePresets = limited ? matched.slice(0, presetLimit) : matched;

  return (
    <div className="bf-taginput-wrap" data-presets-when={presetsWhen === "focus" ? "focus" : undefined}>
      <div className="bf-taginput">
        {name && tags.map((t) => <input key={t} type="hidden" name={name} value={t} />)}
        {tags.map((t) => (
          <span className="bf-tag" key={t}>
            {t}
            <button
              type="button"
              className="bf-tag__remove"
              aria-label={`${t} を削除`}
              onClick={() => remove(t)}
            >
              <X size="0.9em" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          className="bf-taginput__input"
          value={draft}
          placeholder={placeholder}
          aria-label={ariaLabel}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
          onBlur={() => draft && add(draft)}
        />
      </div>
      {availablePresets.length > 0 && (
        <div className="bf-taginput__presets">
          {availablePresets.map((p) => (
            <button
              type="button"
              key={p}
              className="bf-taginput__preset"
              disabled={disabled}
              onMouseDown={keepFocus}
              onClick={() => add(p)}
            >
              ＋ {p}
            </button>
          ))}
          {limited ? (
            <button type="button" className="bf-taginput__preset bf-taginput__preset--more" aria-expanded={false} onMouseDown={keepFocus} onClick={() => setShowAll(true)}>
              候補をすべて見る（{matched.length}）
            </button>
          ) : null}
          {presetLimit !== undefined && showAll && query === "" && matched.length > presetLimit ? (
            <button type="button" className="bf-taginput__preset bf-taginput__preset--more" aria-expanded onMouseDown={keepFocus} onClick={() => setShowAll(false)}>
              候補を閉じる
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
