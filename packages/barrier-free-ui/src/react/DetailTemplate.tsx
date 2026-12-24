import type { ReactNode } from "react";
import { PageHeader } from "./Layout";

export type DetailTemplateProps = {
  /** 頭の左の絵（顔写真 ClientAvatar など） */
  media?: ReactNode;
  title?: ReactNode;
  /** 名前の下の小さい字の並び（「利用者番号: … / 被保険者番号: …」） */
  description?: ReactNode;
  /** 名前の横の状態（利用状態のメニュー・Badge）。h1 の外に置く */
  status?: ReactNode;
  /** 頭の右の操作（〔編集〕〔削除〕・〔顧客管理で開く〕） */
  actions?: ReactNode;
  /** 頭と中身の間に出す注記（権限が無いタブの帯など） */
  notice?: ReactNode;
  /** 中身（中のタブ FolderTabs と、その中の節） */
  children?: ReactNode;
};

export function DetailTemplate({ media, title, description, status, actions, notice, children }: DetailTemplateProps) {
  return (
    <div className="bf-detail-template">
      {title != null ? (
        <div className="bf-detail-template__head">
          <div className="bf-detail-template__who">
            {media}
            <PageHeader title={title} description={description} />
            {status}
          </div>
          {actions ? <div className="bf-detail-template__actions">{actions}</div> : null}
        </div>
      ) : null}
      <div className="bf-detail-template__body">
        {notice}
        {children}
      </div>
    </div>
  );
}

/** 空の値の印（項目と値の並びで、値が無いときに出す） */
export const DETAIL_NONE = "—";

/** 項目と値の並び（下線の形）。項目名の列の幅はそろえる（11em）・行の幅は読みやすい幅に抑える */
export function DetailFields({ children }: { children: ReactNode }) {
  return <dl className="bf-detail-fields">{children}</dl>;
}

/** 項目と値の 1 行。値が空（null・undefined・""）なら「—」を出す（行は消さない＝何が無いかが分かる）。badge は値の右 */
export function DetailField({ label, value, badge }: { label: ReactNode; value: ReactNode; badge?: ReactNode }) {
  const empty = value === null || value === undefined || value === "";
  return (
    <div className="bf-detail-fields__row">
      <dt className="bf-detail-fields__label">{label}</dt>
      <dd className="bf-detail-fields__value">
        {empty ? DETAIL_NONE : value}
        {badge ?? null}
      </dd>
    </div>
  );
}

export function DetailPair({ children }: { children: ReactNode }) {
  return (
    <div className="bf-detail-pair">
      <div className="bf-detail-pair__grid">{children}</div>
    </div>
  );
}

/**
 * DetailPair の片側に節を縦に積む入れ物（例 右 = 保険・認定 + 担当）。狭い幅では並びの順に 1 列（本人 → 保険・認定 → 担当）
 */
export function DetailColumn({ children }: { children: ReactNode }) {
  return <div className="bf-detail-column">{children}</div>;
}

export function DetailSection({
  title,
  marker,
  actions,
  children,
}: {
  title: ReactNode;
  marker?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="bf-detail-section">
      <div className="bf-detail-section__head">
        {}
        <h3 className="bf-detail-section__title">
          {title}
          {marker ? <span className="bf-detail-section__marker">{marker}</span> : null}
        </h3>
        {actions ? <div className="bf-detail-section__actions">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** 節の中の小見出しと、その下の中身（表・項目の並び） */
export function DetailSub({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="bf-detail-sub">
      <h4 className="bf-detail-sub__title">{title}</h4>
      {children}
    </div>
  );
}

/** 記録が無い・読めないときの一言（小さい字） */
export function DetailEmpty({ children }: { children: ReactNode }) {
  return <p className="bf-detail-empty">{children}</p>;
}

/**
 * 素の表（bf-ui の表のクラス・詰めた形）。Server Component から DataTable に render を渡さずに描ける。caption は読み上げだけ。
 * mobile="list" は、スマホの幅で 1 行を 1 つのまとまりにする（1 列目が見出し・ほかの列は「列の名前 値」。CSS は DataTable の一覧の形と同じ）。
 * tail は、右の端の列をひとまとまりにして分ける（左の数と、そこから出した結果など）: `from` 番目から右の列の地を 1 段変え、左に太めの罫、
 * 上に 1 段の見出し（`label`）。スマホの幅の形では「label: 列の名前」で出る
 */
export function DetailTable({
  caption,
  head,
  rows,
  mobile,
  tail,
}: {
  caption: string;
  head: readonly string[];
  rows: readonly (readonly ReactNode[])[];
  mobile?: "list";
  tail?: { label: string; from: number };
}) {
  const from = tail?.from ?? head.length;
  const tint = (j: number) => (j < from ? {} : { "data-tail": j === from ? "start" : "" });
  const th = (h: string, j: number, rowSpan?: number) => (
    <th key={j} scope="col" rowSpan={rowSpan} {...tint(j)}>
      {h}
    </th>
  );
  return (
    <div className="bf-table-wrap" data-mobile={mobile}>
      <table className="bf-table bf-table--compact bf-detail-table">
        <caption className="bf-sr-only">{caption}</caption>
        <thead>
          <tr>
            {head.slice(0, from).map((h, j) => th(h, j, tail ? 2 : undefined))}
            {tail && (
              <th scope="colgroup" colSpan={head.length - from} data-group="" data-tail="start">
                {tail.label}
              </th>
            )}
          </tr>
          {tail && <tr>{head.slice(from).map((h, j) => th(h, from + j))}</tr>}
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} {...tint(j)} {...(mobile ? (j === 0 ? { "data-mobile": "primary" } : { "data-mobile": "secondary", "data-mobile-label": tail && j >= from ? `${tail.label}: ${head[j]}` : head[j] }) : {})}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 表の 1 列目の見出しを押すと、その行の中身が表の下に開く（どの行の分を開くかは画面が持つ）。リンクの字と、開いている印。行のすぐ下に開くなら DetailExpandTable */
export function DetailRowToggle({
  open,
  controls,
  label,
  onToggle,
  children,
}: {
  open: boolean;
  /** 開いた中身の id */
  controls: string;
  /** 読み上げの名前（見える字を頭に含める） */
  label: string;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className="bf-detail-row-toggle" aria-expanded={open} aria-controls={open ? controls : undefined} aria-label={label} onClick={onToggle}>
      <span>{children}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>
  );
}
