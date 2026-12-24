"use client";

import { useLayoutEffect, useRef, type ReactNode, type Ref } from "react";
import { Menu, X } from "lucide-react";
import { AppTopbar, type Crumb } from "./AppTopbar";
import { RailNav, type RailNavItem } from "./RailNav";
import { useNavDrawer } from "./use-nav-drawer";
import { SwitchBar, ViewSwitch, type ViewSwitchTier, type ViewSwitchTone } from "./ViewSwitch";

/** 2 段目のタブ 1 枚と、そのタブで帯に並べる項目 */
export type HeaderShellTab = {
  key: string;
  label: string;
  /** 狭い幅で詰める短い名前（例「介護」）。読み上げは `label` のまま */
  shortLabel?: string;
  /** タブの絵（SVG。絵文字は使わない） */
  icon?: ReactNode;
  /** タブの色（今いるタブはその色の面・もう一方はその色の文字と薄い面）。省くと帯と同じ調子 */
  tone?: ViewSwitchTone;
  /** このタブの前を空ける（並びの中で種類の違うタブを離して見せる・ViewSwitch の gapBefore） */
  gapBefore?: boolean;
  href: string;
  /** 画面を移らずにその場で済ませるとき（ViewSwitch の onPress） */
  onPress?: () => void;
  /** このタブのときの操作の箱（タブの右に出す中身。よく使う並べ方は `SubjectBox`） */
  box?: ReactNode;
  /** このタブのときの帯（簡易サイドバー）の項目 */
  nav?: readonly RailNavItem[];
  /** 帯の読み上げ名（無ければタブの名前） */
  navLabel?: string;
  /**
   * 出す幅を絞る（省けばどの幅でも出す）。`narrow` = スマホの下のメニューだけに出す近道（ホーム・追加など。帯や箱は持たない）/
   * `wide` = スマホの下のメニューには出さない
   */
  tier?: ViewSwitchTier;
  /** 今いる印を `activeTab` と別に決める（`tier` で幅ごとに並びが違うとき。帯と箱はいつも `activeTab` の物） */
  active?: boolean;
};

/** 選んでいる対象の表示（写真・名前・事実の並び） */
export type HeaderShellSubject = {
  photo?: ReactNode;
  name: ReactNode;
  /** 名前のすぐ右の小さい印。名前が長いときは名前の方を「…」で縮め、印は残す */
  badge?: ReactNode;
  facts?: readonly { key: string; label: string; value: ReactNode; tone?: "default" | "attention" | "danger" }[];
};

export type HeaderShellLinkProps = {
  href: string;
  className: string;
  children: ReactNode;
  role?: "tab";
  "aria-selected"?: boolean;
  "aria-current"?: "page";
  tabIndex?: number;
  "data-tone"?: ViewSwitchTone;
  "aria-label"?: string;
};

export type HeaderShellWorkspace = {
  /** タブの並びの読み上げ名（例「画面の切り替え」） */
  label: string;
  tabs: readonly HeaderShellTab[];
  activeTab: string;
  /** タブの並びを見せるか（既定 true）。false = 行き先が 1 つだけのアプリで、2 段目を操作の箱だけにする（スマホ幅の下のメニューも出ない） */
  showTabs?: boolean;
  /** 帯を出すか（既定 true） */
  rail?: boolean;
  /** 2 段目の右端に置く物（一時の見比べの切り替え 等。ふだんは置かない） */
  trailing?: ReactNode;
  /**
   * 交差の所（帯の上の段 = 2 段目と同じ高さ）に置く項目。どのタブでも常に出る（帯の下の段はタブの項目）。
   * 絵 + 名前を横に並べる。`current` なら帯の今いる項目と同じ印
   */
  corner?: { label: ReactNode; icon?: ReactNode; href: string; current?: boolean };
  /** リンクのレンダラ差し替え（Next.js の <Link> 等） */
  renderLink?: (props: HeaderShellLinkProps) => ReactNode;
};

/** 箱の中のボタンの名前（入りきらない幅では隠れて絵だけになる。ボタンには aria-label を付けること） */
export function SubjectBoxActionLabel({ children }: { children: ReactNode }) {
  return <span className="bf-workspace-action-label">{children}</span>;
}

/**
 * 操作の箱でよく使う並べ方: 左に選んでいる対象（名前は太字。あれば小さい写真と小さい文字の事実）、右寄せに操作のボタンの並び。
 * 入りきらない幅ではボタンの名前を畳む（絵だけ・`SubjectBoxActionLabel`）。対象が無ければ何も出さない（箱を出すかは呼ぶ側）。
 * `children` = 対象の横に置く切り替え（見ている月など）。狭い幅では、対象と操作の下の段へ回る。
 * `menu` = 選んでいる対象への操作のメニュー（歯車の `ActionMenu` 等）。操作の並びのいちばん右に置く（省けば今のまま）。
 * 判定とデータは持たない。
 */
export function SubjectBox({ subject, children, actions, menu }: { subject?: HeaderShellSubject | null; children?: ReactNode; actions?: ReactNode; menu?: ReactNode }) {
  const s = subject;
  if (!s && !children && !actions && !menu) return null;
  return (
    <div className="bf-workspace-box">
      {s ? (
        <span className="bf-workspace-subject" data-badge={s.badge ? "" : undefined}>
          {s.photo ? <span className="bf-workspace-subject__photo">{s.photo}</span> : null}
          <span className="bf-workspace-subject__name">{s.name}</span>
          {s.badge ? <span className="bf-workspace-subject__badge">{s.badge}</span> : null}
          {s.facts && s.facts.length > 0 ? (
            <span className="bf-workspace-subject__facts">
              {s.facts.map((f) => (
                <span
                  key={f.key}
                  className="bf-workspace-subject__fact"
                  data-tone={f.tone && f.tone !== "default" ? f.tone : undefined}
                  aria-label={typeof f.value === "string" ? `${f.label} ${f.value}` : f.label}
                >
                  <span aria-hidden={typeof f.value === "string" ? true : undefined}>{f.value}</span>
                </span>
              ))}
            </span>
          ) : null}
        </span>
      ) : null}
      {children ? <span className="bf-workspace-extra">{children}</span> : null}
      {actions || menu ? (
        <span className="bf-workspace-actions">
          {actions}
          {menu}
        </span>
      ) : null}
    </div>
  );
}

function WorkspaceBar({ ws }: { ws: HeaderShellWorkspace }) {
  const active = ws.tabs.find((t) => t.key === ws.activeTab);
  return (
    <SwitchBar
      trailing={ws.trailing}
      switcher={ws.showTabs === false ? undefined : (
        <ViewSwitch
          label={ws.label}
          items={ws.tabs.map((t) => ({
            id: t.key,
            href: t.href,
            onPress: t.onPress,
            active: t.active ?? t.key === ws.activeTab,
            tier: t.tier,
            tone: t.tone,
            gapBefore: t.gapBefore,
            ariaLabel: t.shortLabel ? t.label : undefined,
            label: (
              <>
                {t.icon ? (
                  <span className="bf-viewswitch__icon" aria-hidden="true">
                    {t.icon}
                  </span>
                ) : null}
                <span className="bf-viewswitch__text">{t.label}</span>
              </>
            ),
            shortLabel: t.shortLabel ? (
              <>
                {t.icon ? (
                  <span className="bf-viewswitch__icon" aria-hidden="true">
                    {t.icon}
                  </span>
                ) : null}
                <span className="bf-viewswitch__text">{t.shortLabel}</span>
              </>
            ) : undefined,
          }))}
          renderLink={ws.renderLink}
        />
      )}
    >
      {active?.box}
    </SwitchBar>
  );
}

export type HeaderShellProps = {
  /** 左端のアプリの名前（ロゴ等） */
  brand: ReactNode;
  brandHref?: string;
  /** アプリの名前の右に出す現在地（`AppShell` の `breadcrumb` と同じ物・同じ見た目。スマホの幅では今いる所だけを 2 行目に出す） */
  breadcrumb?: Crumb[];
  actions?: ReactNode;
  peerSlot?: ReactNode;
  /** 2 本目のバーの中身。`undefined` なら 2 本目を出さない */
  bar?: ReactNode;
  /** 2 本目のバーの器への参照（入れ子の画面が portal で中身を差し込むとき） */
  barRef?: Ref<HTMLDivElement>;
  /** ヘッダーの下の左に置く細い帯（簡易サイドバー = RailNav 等）。2 本目のバーと本文はその右に並ぶ。中身が空なら帯は出ない */
  side?: ReactNode;
  /** 帯の器への参照（入れ子の画面が portal で中身を差し込むとき） */
  sideRef?: Ref<HTMLDivElement>;
  /**
   * タブ付きのヘッダーの型（2 段目にタブ・選んでいる対象・操作、帯にタブごとの項目）。渡すと `bar` / `side` より優先する
   */
  workspace?: HeaderShellWorkspace;
  barPlacement?: "beside-rail" | "above-rail";
  /** 右に重ねる常駐パネル（`AppShell` の aside と同じ） */
  aside?: ReactNode;
  asideOpen?: boolean;
  asideLabel?: string;
  children?: ReactNode;
};

export function HeaderShell({
  brand,
  brandHref = "#",
  breadcrumb,
  actions,
  peerSlot,
  bar,
  barRef,
  side,
  sideRef,
  workspace,
  barPlacement = "beside-rail",
  aside,
  asideOpen = false,
  asideLabel,
  children,
}: HeaderShellProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    const head = root?.querySelector<HTMLElement>(":scope > .bf-topbar");
    if (!root || !head) return;
    const measure = () => {
      const bar = root.querySelector<HTMLElement>(".bf-headershell__bar");
      root.style.setProperty("--bf-peek-top", `${head.offsetHeight + (bar?.offsetHeight ?? 0)}px`);
      if (bar?.offsetHeight) root.style.setProperty("--bf-headershell-bar-h", `${bar.offsetHeight}px`);
      else root.style.removeProperty("--bf-headershell-bar-h");
      const sw = root.querySelector<HTMLElement>(".bf-switchbar__switch");
      const atBottom = !!sw && getComputedStyle(sw).position === "fixed";
      root.style.setProperty("--bf-headershell-bottom", `${atBottom && sw ? sw.offsetHeight : 0}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(head);
    const bar = root.querySelector<HTMLElement>(".bf-headershell__bar");
    if (bar) ro.observe(bar);
    const sw = root.querySelector<HTMLElement>(".bf-switchbar__switch");
    if (sw) ro.observe(sw);
    return () => ro.disconnect();
  }, []);
  const { open: menuOpen, setOpen: setMenuOpen, id: menuId, drawerRef, buttonRef: menuBtnRef } = useNavDrawer("(max-width: 39.99rem)");
  const setSideRef = (el: HTMLDivElement | null) => {
    drawerRef.current = el;
    if (typeof sideRef === "function") sideRef(el);
    else if (sideRef) (sideRef as { current: HTMLDivElement | null }).current = el;
  };
  const singleTab = !!workspace && (workspace.tabs.length <= 1 || workspace.showTabs === false);
  if (workspace) {
    const tab = workspace.tabs.find((t) => t.key === workspace.activeTab);
    bar = workspace.showTabs === false && !tab?.box && !workspace.trailing ? null : <WorkspaceBar ws={workspace} />;
    const rail = (
      <RailNav
        items={tab?.nav ?? []}
        label={tab?.navLabel ?? tab?.label ?? workspace.label}
        renderLink={workspace.renderLink}
      />
    );
    const c = workspace.corner;
    const cornerLink = (p: HeaderShellLinkProps) =>
      workspace.renderLink ? (
        workspace.renderLink(p)
      ) : (
        <a href={p.href} className={p.className} aria-current={p["aria-current"]}>
          {p.children}
        </a>
      );
    side =
      workspace.rail === false ? undefined : c ? (
        <div className="bf-railstack">
          <div className="bf-railcorner">
            {cornerLink({
              href: c.href,
              className: `bf-railcorner__item${c.current ? " bf-railnav__item--active" : ""}`,
              "aria-current": c.current ? "page" : undefined,
              children: (
                <>
                  {c.icon ? (
                    <span className="bf-railnav__icon" aria-hidden="true">
                      {c.icon}
                    </span>
                  ) : null}
                  <span>{c.label}</span>
                </>
              ),
            })}
          </div>
          {rail}
        </div>
      ) : (
        rail
      );
  }
  const hasSide = side !== undefined || !!sideRef;
  const barEl =
    bar !== undefined || barRef ? (
      <div className="bf-headershell__bar" ref={barRef} inert={menuOpen || undefined}>
        {bar}
      </div>
    ) : null;
  const sideEl = hasSide ? (
    <div
      className="bf-headershell__side"
      ref={setSideRef}
      id={menuId}
      data-open={menuOpen || undefined}
      onClick={(e) => {
        if (menuOpen && (e.target as HTMLElement | null)?.closest?.("a[href]")) setMenuOpen(false);
      }}
    >
      {side}
    </div>
  ) : null;
  const menuButton = hasSide ? (
    <button
      type="button"
      ref={menuBtnRef}
      className="bf-headershell__menu"
      aria-expanded={menuOpen}
      aria-controls={menuId}
      aria-label={menuOpen ? "メニューを閉じる" : "メニューを開く"}
      onClick={() => setMenuOpen(!menuOpen)}
    >
      {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
    </button>
  ) : null;
  const content = (
    <main className="bf-appshell__content" inert={menuOpen || undefined}>
      {children}
    </main>
  );
  return (
    <div
      className="bf-appshell bf-headershell"
      ref={rootRef}
      data-bar={barPlacement}
      data-side={hasSide ? "" : undefined}
      data-single-tab={singleTab ? "" : undefined}
    >
      {}
      <AppTopbar brand={brand} brandHref={brandHref} breadcrumb={breadcrumb}>
        {}
        <span className="bf-headershell__actions">{actions}</span>
        {peerSlot != null ? <span className="bf-headershell__peer">{peerSlot}</span> : null}
        {menuButton}
      </AppTopbar>
      {barPlacement === "above-rail" ? barEl : null}
      <div className="bf-headershell__row">
        {sideEl}
        {menuOpen ? <div className="bf-headershell__scrim" aria-hidden="true" onClick={() => setMenuOpen(false)} /> : null}
        {barPlacement === "above-rail" ? (
          content
        ) : (
          <div className="bf-headershell__main">
            {barEl}
            {content}
          </div>
        )}
      </div>
      {aside !== undefined && (
        <aside className="bf-appshell__aside" aria-label={asideLabel} hidden={!asideOpen} inert={menuOpen || undefined}>
          {aside}
        </aside>
      )}
    </div>
  );
}
