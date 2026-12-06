import type { ElementType, ReactNode } from "react";
import { Badge } from "./Badge";
import { SectionCard } from "./Layout";

export function Avatar({
  src,
  initials,
  alt = "",
}: {
  src?: string;
  initials?: string;
  alt?: string;
}) {
  return (
    <span className="bf-avatar" aria-hidden={!alt}>
      {src ? <img src={src} alt={alt} /> : <span>{initials ?? "?"}</span>}
    </span>
  );
}

export function RecordCard({
  avatar,
  title,
  subtitle,
  trailing,
  href,
  onClick,
  linkAs,
  action,
  "aria-label": ariaLabel,
}: {
  avatar?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** リンクに使う部品（Next の `Link` など）。既定は `<a>` */
  linkAs?: ElementType;
  /** カードの外に置く操作。`null` は欄だけを空ける（列をそろえる用） */
  action?: ReactNode;
  /** カード全体の読み上げ名（題だけで足りないとき） */
  "aria-label"?: string;
}) {
  const inner = (
    <>
      {avatar}
      <span className="bf-record__main">
        <span className="bf-record__title" style={{ display: "block" }}>
          {title}
        </span>
        {subtitle && <span className="bf-record__sub" style={{ display: "block" }}>{subtitle}</span>}
      </span>
      <span className="bf-record__trailing">
        {trailing}
        <span className="bf-record__chevron" aria-hidden="true">›</span>
      </span>
    </>
  );

  let card: ReactNode;
  if (href) {
    const Tag: ElementType = linkAs ?? "a";
    card = (
      <Tag className="bf-record" href={href} aria-label={ariaLabel}>
        {inner}
      </Tag>
    );
  } else {
    card = (
      <button type="button" className="bf-record" onClick={onClick} aria-label={ariaLabel}>
        {inner}
      </button>
    );
  }

  if (action === undefined) return card;
  return (
    <div className="bf-record-row">
      {card}
      <div className="bf-record__action">{action}</div>
    </div>
  );
}

export function RecordList({ children }: { children: ReactNode }) {
  return <div className="bf-recordlist">{children}</div>;
}

export function RecordGroup({
  title,
  count,
  tone = "neutral",
  emptyText = "該当するものはありません",
  actions,
  children,
}: {
  title: ReactNode;
  /** 区画の件数（見出しの札に出す） */
  count: number;
  /** "danger" は件数が 1 以上のとき札を赤くする */
  tone?: "neutral" | "danger";
  /** 0 件のときの文言 */
  emptyText?: ReactNode;
  /** 見出しの右に置く操作 */
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <SectionCard
      title={
        <span className="bf-recordgroup__title">
          {title}
          <Badge tone={tone === "danger" && count > 0 ? "danger" : "neutral"}>{count}</Badge>
        </span>
      }
      actions={actions}
    >
      {count === 0 ? (
        <p className="bf-recordgroup__empty">{emptyText}</p>
      ) : (
        <div className="bf-recordlist bf-recordgroup__list">{children}</div>
      )}
    </SectionCard>
  );
}
