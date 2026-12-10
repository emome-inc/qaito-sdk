import type { ReactNode } from "react";
import { EmptyState } from "./EmptyState";
import { PageHeader } from "./Layout";

export type ListUnavailableProps = {
  /** 一覧の名前（見出し）。`header` を渡すときは要らない */
  title?: string;
  /** 見出しの部品（PageHeader）。一覧が出せるときと同じ見出しを出したいときに渡す */
  header?: ReactNode;
  /** 出せない理由 */
  emptyTitle: string;
  /** どうすればよいか */
  description?: ReactNode;
};

export function ListUnavailable({ title, header, emptyTitle, description }: ListUnavailableProps) {
  return (
    <div className="bf-list-unavailable">
      {header ?? <PageHeader title={title ?? ""} />}
      <EmptyState title={emptyTitle} description={description} />
    </div>
  );
}
