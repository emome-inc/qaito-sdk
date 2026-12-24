import type { ButtonHTMLAttributes, ReactNode } from "react";

export function StickyActionBar({
  status,
  result,
  placement = "bottom",
  overlay = false,
  label = "保存の操作",
  children,
}: {
  /** 状況の説明（未保存の件数など）。下の並びでは左、旗では操作の上。任意 */
  status?: ReactNode;
  /** 操作の結果（保存しました・エラーの文）。下の並びでは状況の横、旗では操作の下。任意 */
  result?: ReactNode;
  /** 置き方（既定 = 下に張り付く横の並び・"flag" = 本文の右の端の縦の旗） */
  placement?: "bottom" | "flag";
  /** 旗を本文の上に重ねる（札の幅の余白を本文の右に空けない）。どの画面にも出る補助の旗だけに使う。既定は空ける。
   * 旗にならない幅では、下に張り付けずページの最後に置く */
  overlay?: boolean;
  /** 領域の読み上げ名 */
  label?: string;
  /** 操作（旗では FlagTab・下の並びでは Button も可）。旗では上から並ぶ（いちばん下が主の操作）。札の名前は 4 字まで */
  children: ReactNode;
}) {
  return (
    <div className={`bf-sticky-actions${placement === "flag" ? " bf-sticky-actions--flag" : ""}`} data-overlay={overlay ? "" : undefined} role="region" aria-label={label}>
      {status !== undefined && <div className="bf-sticky-actions__status">{status}</div>}
      <div className="bf-sticky-actions__actions">{children}</div>
      <div className="bf-sticky-actions__result" aria-live="polite">
        {result}
      </div>
    </div>
  );
}

/** 旗の札の色の役目（どれも主色の同じ色相）。primary = 主色の塗り（主の操作・完了 等・塗りは 1 枚だけ）／
 * calm = 主色を少し敷いた薄い面 + 濃い主色の文字（下書きの保存 等）／neutral = さらに薄い面 + 濃い主色の文字（補助・新規作成 等） */
export type FlagTabTone = "primary" | "calm" | "neutral";

/**
 * 旗（`StickyActionBar placement="flag"`）の札 1 枚。上に絵・その下に名前の縦書き。名前は短く（4 字くらいまで）、
 * 読み上げの名前は `ariaLabel`（「下書きを保存」等の動詞の形）。画面が狭いとき（下の横の並び）は普通のボタンの見た目になる
 * （primary = 主のボタン・ほか = secondary）
 */
export function FlagTab({
  tone = "neutral",
  icon,
  label,
  ariaLabel,
  loading = false,
  groupStart = false,
  disabled,
  className,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  tone?: FlagTabTone;
  /** 絵（lucide 等・18px くらい） */
  icon?: ReactNode;
  /** 札の名前（4 字まで・縦書きになる） */
  label: string;
  /** 読み上げの名前（省くと label） */
  ariaLabel?: string;
  /** 保存中（押せない・くるくる） */
  loading?: boolean;
  /** この札から新しい組（印だけ。既定の見た目では間を変えない） */
  groupStart?: boolean;
}) {
  return (
    <button
      type="button"
      className={`bf-button bf-flagtab${className ? ` ${className}` : ""}`}
      data-variant={tone === "primary" ? "primary" : "secondary"}
      data-size="md"
      data-tone={tone}
      data-group-start={groupStart ? "" : undefined}
      aria-label={ariaLabel ?? label}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      {...rest}
    >
      <span className="bf-flagtab__icon" aria-hidden="true">
        {loading ? <span className="bf-flagtab__spinner" /> : icon}
      </span>
      <span className="bf-flagtab__label">{label}</span>
    </button>
  );
}
