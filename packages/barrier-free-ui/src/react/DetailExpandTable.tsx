"use client";

import { Fragment, useState, type MouseEvent, type ReactNode } from "react";

export type DetailExpandRow = {
  key: string;
  cells: readonly ReactNode[];
  /** 開いた中身。null の行は開かない（印なし・押せない） */
  content: ReactNode | null;
  /** 開閉のボタンの読み上げ（「入浴介助加算の要件」） */
  label: string;
};

export function DetailExpandTable({
  id,
  caption,
  head,
  widths,
  rows,
  mobile,
}: {
  /** 開閉のボタンと中身を結ぶ id のベース（ページの中で 1 つ。useId は rewrite で配る面でずれるので、画面が渡す） */
  id: string;
  caption: string;
  head: readonly string[];
  /** 列の幅（`8rem` など。undefined の列が残りを取る）。同じ並びの表が縦に続くとき、列をそろえる */
  widths?: readonly (string | undefined)[];
  rows: readonly DetailExpandRow[];
  /** スマホの幅で 1 行を 1 つのまとまりにする（DetailTable と同じ）。中身はまとまりの下に開く */
  mobile?: "list";
}) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const onRow = (key: string) => (e: MouseEvent<HTMLElement>) => {
    if (!(e.target as HTMLElement).closest("a, button")) toggle(key);
  };

  return (
    <div className="bf-table-wrap" data-mobile={mobile}>
      <table className="bf-table bf-table--compact bf-detail-table bf-detail-table--expand" data-widths={widths ? "" : undefined}>
        <caption className="bf-sr-only">{caption}</caption>
        <colgroup>
          {head.map((h, i) => (
            <col key={h} style={widths?.[i] ? { width: widths[i] } : undefined} />
          ))}
          <col className="bf-detail-table__toggle-col" />
        </colgroup>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
            <th scope="col">
              <span className="bf-sr-only">開閉</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells, content, label }) => {
            const isOpen = content !== null && open.has(key);
            return (
              <Fragment key={key}>
                <tr data-clickable={content === null ? undefined : ""} data-open={isOpen ? "" : undefined} onClick={content === null ? undefined : onRow(key)}>
                  {cells.map((c, j) => (
                    <td key={j} {...(mobile ? (j === 0 ? { "data-mobile": "primary" } : { "data-mobile": "secondary", "data-mobile-label": head[j] }) : {})}>
                      {c}
                    </td>
                  ))}
                  <td data-toggle="" {...(mobile ? { "data-mobile": "trailing" } : {})}>
                    {content !== null && (
                      <button type="button" className="bf-detail-table__toggle" aria-label={label} aria-expanded={isOpen} aria-controls={isOpen ? `${id}-${key}` : undefined} onClick={() => toggle(key)}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </button>
                    )}
                  </td>
                </tr>
                {isOpen && (
                  <tr className="bf-detail-table__more" id={`${id}-${key}`}>
                    <td colSpan={head.length + 1}>{content}</td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
