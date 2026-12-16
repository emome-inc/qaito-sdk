"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./Button";
import { FilterPanel, FilterToggle, MobileFilters } from "./ListFilters";

export type ListTemplateProps = {
  mobileCompact?: boolean;
  activeFilterCount?: number;
  /** 見出し（PageHeader）。ページの側で出しているときは渡さない */
  header?: ReactNode;
  /** 1 段目の左の検索（SearchInput）。幅はこの部品が決める */
  search?: ReactNode;
  /** 操作や絞り込みが多い一覧では検索欄の基準幅を詰める */
  searchSize?: "default" | "compact";
  /** 1 段目の検索の右に並べる絞り込み（幅を決めた箱に入れた BigSelect など） */
  filters?: ReactNode;
  /** 2 段目の左のあかさたな（KanaRowFilter）。渡すと絞り込みは 2 段になる */
  kana?: ReactNode;
  /** 詳細条件（FilterToggle と FilterPanel）。渡さなければ「詳細条件」を出さない */
  advanced?: {
    open: boolean;
    onToggle: () => void;
    /** 詳細条件のどれかが効いている（ボタンに印が付く） */
    active: boolean;
    /** パネルの中身（FilterField の並び） */
    content: ReactNode;
  };
  /** 「条件をクリア」。渡さなければ出さない */
  clear?: { disabled: boolean; onClear: () => void };
  /** 絞り込みと件数の間に出す注記（「所属事業所が未設定の利用者のみ」など） */
  notice?: ReactNode;
  /** 件数の行（ListCountRow）。出さないときは渡さない */
  count?: ReactNode;
  /** 0 件のときの空の表示（EmptyState）。渡すと表の代わりに出す */
  empty?: ReactNode;
  /** 表（DataTable） */
  children?: ReactNode;
  /** 表の外に置くもの（削除の確認の Dialog など） */
  after?: ReactNode;
};

export function ListTemplate({ mobileCompact = false, activeFilterCount = 0, header, search, searchSize = "default", filters, kana, advanced, clear, notice, count, empty, children, after }: ListTemplateProps) {
  const controls =
    advanced || clear ? (
      <div className="bf-list-template__controls">
        {advanced && <FilterToggle open={advanced.open} onToggle={advanced.onToggle} active={advanced.active} />}
        {clear && (
          <Button type="button" variant="secondary" className="bf-list-template__clear" disabled={clear.disabled} onClick={clear.onClear}>
            <X aria-hidden="true" />
            条件をクリア
          </Button>
        )}
      </div>
    ) : null;
  const hasFilters = Boolean(search || filters || kana || controls);

  return (
    <div className="bf-list-template">
      {header}
      {mobileCompact && hasFilters && (
        <div className="bf-mobile-only bf-list-template__mobile">
          <div className="bf-list-template__row">
            <div className="bf-list-template__mobile-search">{search}</div>
            <MobileFilters activeFilterCount={activeFilterCount} canClear={!clear?.disabled} onClear={clear?.onClear}>
              <FilterPanel>
                {filters}
                {kana}
                {advanced?.content}
              </FilterPanel>
            </MobileFilters>
          </div>
        </div>
      )}
      {hasFilters && (
        <div className={`bf-list-template__filters${mobileCompact ? " bf-desktop-only" : ""}`}>
          <div className="bf-list-template__row">
            {search && <div className="bf-list-template__search" data-size={searchSize === "compact" ? "compact" : undefined}>{search}</div>}
            {filters}
            {!kana && controls}
          </div>
          {kana && (
            <div className="bf-list-template__row">
              {kana}
              {controls}
            </div>
          )}
          {advanced?.open && <FilterPanel>{advanced.content}</FilterPanel>}
        </div>
      )}
      {notice}
      {count}
      {empty ?? children}
      {after}
    </div>
  );
}
