import type { ElementType, ReactNode } from "react";
import { Badge } from "./Badge";

/** 表紙の中身（絵と、今日・ここがどこか・いちばん見る数 1 つ） */
export type HomeCoverContent = {
  /** 絵の URL（1600×480。左の 44% は文字のために空けて描く）。飾りなので読み上げない */
  src: string;
  /** 絵の明るさ。広い幅で絵に重ねる文字の色を決める（画面の明るさではない） */
  scheme: "light" | "dark";
  /** 日付など、題の上の 1 行 */
  line: string;
  title: string;
  count?: { label: string; value: string; href?: string };
  /** 数の下に並べる短い札（「欠席 2 名」など） */
  chips?: readonly string[];
};

/** 表紙。広い幅では絵の左の空きに文字を重ね、狭い幅では絵の下に文字を出す。挨拶は置かない */
export function HomeCover({
  cover,
  wide = false,
  linkAs: LinkTag = "a",
}: {
  cover: HomeCoverContent;
  /** 本文の余白の外（ヘッダーのすぐ下・左右の端）まで出す */
  wide?: boolean;
  linkAs?: ElementType;
}) {
  const { count, chips = [] } = cover;
  const countBody = count && (
    <>
      <span className="bf-home-cover__label">{count.label}</span>
      <span className="bf-home-cover__value">{count.value}</span>
    </>
  );
  return (
    <section aria-label="今日" className="bf-home-cover" data-wide={wide || undefined}>
      <div className="bf-home-cover__box" data-scheme={cover.scheme}>
        <img className="bf-home-cover__img" src={cover.src} alt="" width={1600} height={480} fetchPriority="high" />
        <div className="bf-home-cover__text">
          <p className="bf-home-cover__line">{cover.line}</p>
          <p className="bf-home-cover__title">{cover.title}</p>
          {count &&
            (count.href ? (
              <LinkTag href={count.href} className="bf-home-cover__count">
                {countBody}
              </LinkTag>
            ) : (
              <p className="bf-home-cover__count">{countBody}</p>
            ))}
          {chips.length > 0 && (
            <ul className="bf-home-cover__chips">
              {chips.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/** 箱の格子。3 つずつ並べ、足りない段は残りの幅を分け合う。狭い所では 1 列 */
export function HomeBoxes({ children }: { children: ReactNode }) {
  return <div className="bf-home-boxes">{children}</div>;
}

export function HomeBox({
  id,
  title,
  note,
  more,
  wide = false,
  linkAs: LinkTag = "a",
  children,
}: {
  /** 見出しの id（箱の名前になる） */
  id: string;
  title: string;
  /** 見出しの横の一言（数と内訳） */
  note?: string;
  more?: { href: string; label: string };
  /** 横いっぱいに出す */
  wide?: boolean;
  linkAs?: ElementType;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="bf-home-box" data-wide={wide || undefined}>
      <div className="bf-home-box__head">
        <h2 id={id}>{title}</h2>
        {note && <p>{note}</p>}
        {more && <LinkTag href={more.href}>{more.label}</LinkTag>}
      </div>
      {children}
    </section>
  );
}

export type HomeFlowStep = {
  key: string;
  label: string;
  /** 段の右の数（「12 名」「2 / 5」など） */
  value: string;
  /** 棒の長さ（0〜1） */
  ratio: number;
  href?: string;
};

/** 流れの帯。仕事の順に段を並べ、段ごとに済んだ数と割合の棒を出す。棒は飾りなので、伝える事は `value` の字に書く */
export function HomeFlow({ steps, linkAs: LinkTag = "a" }: { steps: readonly HomeFlowStep[]; linkAs?: ElementType }) {
  return (
    <ol className="bf-home-flow">
      {steps.map((s) => {
        const body = (
          <>
            <span className="bf-home-flow__label">{s.label}</span>
            <span className="bf-home-flow__value">{s.value}</span>
            <span className="bf-home-flow__bar" aria-hidden="true">
              <span style={{ width: `${Math.min(1, Math.max(0, s.ratio)) * 100}%` }} />
            </span>
          </>
        );
        return (
          <li key={s.key}>
            {s.href ? (
              <LinkTag href={s.href} className="bf-home-flow__step">
                {body}
              </LinkTag>
            ) : (
              <div className="bf-home-flow__step">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export type HomeRow = {
  key: string;
  /** 名前の前の短い札 */
  tag?: string;
  title: string;
  /** 名前の後ろの薄い補足 */
  meta?: string;
  /** 重いもの（期限切れなど）だけ札を赤にする。札の文にも書く */
  attention?: boolean;
  href?: string;
};

const ROWS_MAX = 5;

/** 箱の中の一覧。行は `max`（既定 5 つ）まで。入り切らない分は「ほか N 件」（`moreHref` があれば押せる）。0 件は `empty` の 1 行 */
export function HomeRows({
  rows,
  empty,
  moreHref,
  max = ROWS_MAX,
  linkAs: LinkTag = "a",
}: {
  rows: readonly HomeRow[];
  empty: string;
  moreHref?: string;
  max?: number;
  linkAs?: ElementType;
}) {
  if (rows.length === 0) return <p className="bf-home-box__empty">{empty}</p>;
  const rest = rows.length - max;
  return (
    <ul className="bf-home-rows">
      {rows.slice(0, max).map((r) => (
        <li key={r.key}>
          {r.tag && (
            <Badge tone={r.attention ? "danger" : "neutral"} size="sm">
              {r.tag}
            </Badge>
          )}
          <span className="bf-home-rows__title">{r.href ? <LinkTag href={r.href}>{r.title}</LinkTag> : r.title}</span>
          {r.meta && <span className="bf-home-rows__meta">{r.meta}</span>}
        </li>
      ))}
      {rest > 0 && <li>{moreHref ? <LinkTag href={moreHref}>ほか {rest} 件</LinkTag> : `ほか ${rest} 件`}</li>}
    </ul>
  );
}
