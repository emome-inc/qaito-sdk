import type { AnchorHTMLAttributes, ElementType, ReactNode } from "react";
import { ChevronRight, TriangleAlert } from "lucide-react";

/** 一覧の入れ物（`<ul>`） */
export function ProgressRowList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul className="bf-progressrows" aria-label={label}>
      {children}
    </ul>
  );
}

/** 段の進み具合。棒は `total` 本並び、先頭から `done` 本が塗られる */
export type ProgressRowSteps = {
  total: number;
  done: number;
  /** 棒の下の短い文字（「確認 2/4」「未作成」など） */
  caption?: ReactNode;
  /** 読み上げ用の名前（棒は読み上げない。文字だけでは何の段か分からないときに付ける） */
  ariaLabel?: string;
};

function isEmptyNode(node: ReactNode): boolean {
  return node === undefined || node === null || node === false || node === "" || (Array.isArray(node) && node.length === 0);
}

/** 一覧の 1 行（`<li>`） */
export function ProgressRow({
  title,
  meta,
  steps,
  notices,
  action,
}: {
  /** 名前。行き先があるなら `<Link>` をそのまま渡す（色・下線は部品がそろえる） */
  title: ReactNode;
  /** 名前の横の控えめな補足（件数・日数など） */
  meta?: ReactNode;
  steps?: ProgressRowSteps;
  /** 警告の札（`ProgressRowNotice` を並べる）。無ければ札の段を出さない */
  notices?: ReactNode;
  /** 右端の操作（アイコンだけの開くボタン 1 つを想定）。無くても列の幅は空けておく */
  action?: ReactNode;
}) {
  const total = steps ? Math.max(0, Math.floor(steps.total)) : 0;
  const done = steps ? Math.max(0, Math.min(total, Math.floor(steps.done))) : 0;
  return (
    <li className="bf-progressrow">
      <span className="bf-progressrow__title">{title}</span>
      {!isEmptyNode(meta) && <span className="bf-progressrow__meta">{meta}</span>}
      {steps && (
        <div className="bf-progressrow__steps" aria-label={steps.ariaLabel}>
          <span className="bf-progressrow__bars" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <i key={i} className="bf-progressrow__bar" data-done={i < done || undefined} />
            ))}
          </span>
          {!isEmptyNode(steps.caption) && <span className="bf-progressrow__caption">{steps.caption}</span>}
        </div>
      )}
      {!isEmptyNode(notices) && <div className="bf-progressrow__notices">{notices}</div>}
      <span className="bf-progressrow__action">{action}</span>
    </li>
  );
}

/** danger = 先へ進めない（地にも赤を敷く）/ warning = 気をつける（灰の地に赤の字。黄を足して画面の色を増やさない） */
export type ProgressRowNoticeTone = "danger" | "warning";

/**
 * 行の警告の札。`href` を渡すとリンク（直す画面へ飛ぶ）、無ければ `<span>`。
 * 札を HoverHint で包んで説明を出すときは、`<span>` には `tabIndex={0}` と `aria-label` を渡す
 * （キーボード・タップでも説明が開くように）。
 */
export function ProgressRowNotice({
  tone = "warning",
  icon,
  trailing,
  href,
  linkAs,
  children,
  className,
  ...rest
}: {
  tone?: ProgressRowNoticeTone;
  /** 先頭のアイコン。既定は警告の三角。`null` で消す */
  icon?: ReactNode;
  /** 末尾のアイコン。既定はリンクのときだけ「›」。`null` で消す */
  trailing?: ReactNode;
  /** 行き先。渡すとリンクになる */
  href?: string;
  /** リンクに使う部品（Next の `Link` など）。既定は `<a>` */
  linkAs?: ElementType;
  children: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLElement>, "children" | "href">) {
  const lead = icon === undefined ? <TriangleAlert aria-hidden="true" /> : icon;
  const tail = trailing === undefined ? (href !== undefined ? <ChevronRight aria-hidden="true" /> : null) : trailing;
  const cls = `bf-progressrow-notice${className ? ` ${className}` : ""}`;
  const inner = (
    <>
      {lead}
      <span className="bf-progressrow-notice__text">{children}</span>
      {tail}
    </>
  );
  if (href !== undefined) {
    const Tag: ElementType = linkAs ?? "a";
    return (
      <Tag href={href} className={cls} data-tone={tone} {...rest}>
        {inner}
      </Tag>
    );
  }
  return (
    <span className={cls} data-tone={tone} {...rest}>
      {inner}
    </span>
  );
}
