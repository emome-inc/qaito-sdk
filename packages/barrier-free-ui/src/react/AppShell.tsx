"use client";

import { Menu, X } from "lucide-react";
import type { ReactNode } from "react";
import { AppTopbar, type Crumb } from "./AppTopbar";
import { PinnedTabs, usePinnedTabs, type AppShellPins } from "./PinnedTabs";
import { Sidebar, type SidebarSection } from "./Sidebar";
import { useNavDrawer } from "./use-nav-drawer";

export type AppShellProps = {
  brand: ReactNode;
  brandHref?: string;
  breadcrumb?: Crumb[];
  /** ナビ項目（単一ソース） */
  nav: SidebarSection[];
  /** Topbar 右側のアクション（SizeToggle / 事業所表示等） */
  topbarActions?: ReactNode;
  /**
   * サイドバー最下部のアプリ固有の表示（E-CALL の電話番号など）。氏名・事業所名は置かない（ヘッダーのアカウントの箱）。
   */
  sidebarFooter?: ReactNode;
  /** サイドバー折りたたみ状態の localStorage キー */
  sidebarPersistKey?: string;
  /** リンクのレンダラ差し替え（Next.js <Link> 等）。Sidebar に伝播 */
  renderLink?: Parameters<typeof Sidebar>[0]["renderLink"];
  /**
   * 右に**重ねて**出す常駐パネル（モジュールエージェントのドック等）。
   * 裏の画面のレイアウトは動かさない（overlay）。暗幕は出さず、パネルの外は普通に操作できる。
   * 狭幅（≤ 64rem）では下からのシートになる。開閉は `asideOpen`（呼び出し側が持つ）。
   * 中身はここでは知らない（Next の router・SSE を知る部品は面の骨格側に置く）。
   */
  aside?: ReactNode;
  asideOpen?: boolean;
  /** `aside` の読み上げ名（例「AI アシスタント」） */
  asideLabel?: string;
  /**
   * 本文の上の `PageHeader` の見せ方。"hidden" = 題と説明を目に見せない（題の h1 は読み上げに残る・画面の名前はパンくずで分かる）。
   * `actions`・`titleAside` は残り、どちらも無ければ行ごと消える。画面の側は何も変えない。
   * `DetailTemplate` の頭（人の名前と写真）は対象外
   */
  pageHeader?: "visible" | "hidden";
  /** 自分で並べるタブ（本文の上）。渡すと、サイドバーの項目をつかんで落とすかピンで足せる。渡さなければ何も出ない */
  pins?: AppShellPins;
  children?: ReactNode;
};

export function AppShell({
  brand,
  brandHref = "#",
  breadcrumb,
  nav,
  topbarActions,
  sidebarFooter,
  sidebarPersistKey,
  renderLink,
  aside,
  asideOpen = false,
  asideLabel,
  pageHeader = "visible",
  pins,
  children,
}: AppShellProps) {
  const { open, setOpen, id, drawerRef, buttonRef } = useNavDrawer("(max-width: 63.99rem)");
  const pinned = usePinnedTabs(pins, nav, drawerRef);

  return (
    <div className={`bf-appshell bf-appshell--sidebar${open ? " bf-appshell--drawer-open" : ""}`} data-page-header={pageHeader === "hidden" ? "hidden" : undefined}>
      <AppTopbar
        className="bf-appshell__topbar"
        brand={brand}
        brandHref={brandHref}
        breadcrumb={breadcrumb}
        menu={
          <button
            type="button"
            ref={buttonRef}
            className="bf-appshell__drawer-toggle"
            aria-label={open ? "メニューを閉じる" : "メニューを開く"}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        }
      >
        {topbarActions}
      </AppTopbar>
      <div className="bf-appshell__row">
        <div
          className="bf-appshell__sidebar"
          id={id}
          ref={drawerRef}
          onClickCapture={(e) => {
            const hit = (e.target as HTMLElement | null)?.closest("a,button");
            if (open && hit && !hit.hasAttribute("aria-expanded") && !hit.hasAttribute("aria-pressed")) setOpen(false);
          }}
          {...pinned.sidebarHandlers}
        >
          <Sidebar sections={nav} footer={sidebarFooter} persistKey={sidebarPersistKey} pins={pinned.sidebarPins} renderLink={renderLink} />
        </div>
        {}
        <div className="bf-appshell__scrim" aria-hidden="true" onClick={() => setOpen(false)} />
        <div className="bf-appshell__main" inert={open || undefined}>
          <PinnedTabs state={pinned} renderLink={renderLink} />
          <main className="bf-appshell__content">{children}</main>
        </div>
      </div>
      {aside !== undefined && (
        <aside className="bf-appshell__aside" aria-label={asideLabel} hidden={!asideOpen} inert={open || undefined}>
          {aside}
        </aside>
      )}
    </div>
  );
}
