"use client";

import { KANA_ROWS, type KanaRow } from "./kana";
import { ToggleChips } from "./ToggleChips";

/** 「すべて」の札の値（行の名前と重ならない） */
const ALL = "__all__";

type FilterProps = {
  mode?: "filter";
  /** 選んでいる行（null = すべて） */
  value: KanaRow | null;
  onChange: (row: KanaRow | null) => void;
  /** グループの読み上げ名 */
  label?: string;
};

type JumpProps = {
  mode: "jump";
  /** 行き先のある行（無い行は押せない） */
  available: ReadonlySet<KanaRow>;
  /** その行の最初の人へ移る */
  onJump: (row: KanaRow) => void;
  /** まとまりの読み上げ名 */
  label?: string;
};

export function KanaRowFilter(props: FilterProps | JumpProps) {
  if (props.mode === "jump") {
    const { available, onJump, label = "五十音で行へ移る" } = props;
    return (
      <nav className="bf-chips bf-kana-rows" data-size="md" aria-label={label}>
        {KANA_ROWS.map((row) => {
          const has = available.has(row);
          return (
            <button
              key={row}
              type="button"
              className="bf-chips__btn"
              aria-label={has ? `${row}行へ移る` : `${row}行はありません`}
              disabled={!has}
              onClick={() => onJump(row)}
            >
              <span className="bf-chips__face">{row}</span>
            </button>
          );
        })}
      </nav>
    );
  }
  const { value, onChange, label = "頭文字で絞り込み" } = props;
  return (
    <ToggleChips
      className="bf-kana-rows"
      label={label}
      value={[value ?? ALL]}
      onChange={(next) => {
        const row = next.find((v) => v !== ALL);
        onChange(row ? (row as KanaRow) : null);
      }}
      options={[{ value: ALL, label: "すべて" }, ...KANA_ROWS.map((row) => ({ value: row, label: row, ariaLabel: `${row}行` }))]}
    />
  );
}
