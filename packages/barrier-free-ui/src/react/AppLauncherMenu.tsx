"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LayoutGrid } from "lucide-react";
import { AppTile } from "../icons";
import { useBfTier } from "./breakpoints";
import { FullscreenDialog } from "./FullscreenDialog";

export type AppLauncherTile = {
  key: string;
  name: string;
  href: string;
  iconName: string | null;
  logoUrl?: string | null;
  themeToken?: string | null;
  /** 別タブで開く */
  external?: boolean;
  /** `data-app-slug`（最近使ったアプリの履歴が拾う印） */
  appSlug?: string;
};

export type AppLauncherSection = { key: string; label: string; tiles: AppLauncherTile[] };

export type AppLauncherMenuProps = {
  sections: AppLauncherSection[];
  /** 頭の帯（ポータル・管理コンソール）。空なら出さない */
  pillars?: AppLauncherTile[];
  /** 今いる面のマスの key（aria-current を付ける） */
  currentKey?: string;
  /** 初めて開いたときに呼ぶ */
  onFirstOpen?: () => void;
  /** 素材を取っている間 true（「読み込み中…」を出す） */
  loading?: boolean;
  label?: string;
  loadingLabel?: string;
  pillarsLabel?: string;
  /** 全面（スマホ）のときの ✕ の読み上げ名 */
  closeLabel?: string;
};

export function AppLauncherMenu({
  sections,
  pillars = [],
  currentKey,
  onFirstOpen,
  loading = false,
  label = "アプリ一覧",
  loadingLabel = "読み込み中…",
  pillarsLabel = "ポータル・管理コンソール",
  closeLabel = "閉じる",
}: AppLauncherMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const opened = useRef(false);
  const sheet = useBfTier() === "phone";
  const [host, setHost] = useState<HTMLElement | null>(null);

  function toggle() {
    const next = !open;
    if (next) setHost((rootRef.current?.closest(".bf-root, [class*='bf-theme-']") as HTMLElement | null) ?? document.body);
    setOpen(next);
    if (next && !opened.current) {
      opened.current = true;
      onFirstOpen?.();
    }
  }

  useEffect(() => {
    if (!open || sheet) return;
    function onDoc(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, sheet]);

  const tile = (t: AppLauncherTile, className: string): ReactNode => (
    <AppTile
      key={t.key}
      size="sm"
      solid
      className={className}
      href={t.href}
      role="menuitem"
      {...(t.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...(t.appSlug ? { "data-app-slug": t.appSlug } : {})}
      aria-current={t.key === currentKey ? "page" : undefined}
      onClick={() => setOpen(false)}
      name={t.name}
      iconName={t.iconName}
      logoUrl={t.logoUrl}
      color={t.themeToken}
    />
  );

  const panel = (
    <div className={sheet ? "bf-launcher__panel bf-launcher__panel--sheet" : "bf-launcher__panel"} role="menu" aria-label={label}>
      {pillars.length > 0 && (
        <div role="group" aria-label={pillarsLabel} className="bf-launcher__pillars">
          {pillars.map((t) => tile(t, "bf-launcher__item bf-launcher__pillar"))}
        </div>
      )}
      {sections.map((s) => (
        <div key={s.key} role="group" aria-label={s.label} style={{ display: "contents" }}>
          <p aria-hidden="true" className="bf-launcher__title">{s.label}</p>
          {s.tiles.map((t) => tile(t, "bf-launcher__item"))}
        </div>
      ))}
      {loading && (
        <p role="status" className="bf-launcher__title">{loadingLabel}</p>
      )}
    </div>
  );

  return (
    <div className="bf-launcher" ref={rootRef}>
      <button
        type="button"
        className="bf-launcher__button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={toggle}
      >
        <LayoutGrid size={20} aria-hidden="true" />
      </button>

      {open && !sheet && panel}
      {open && sheet && host
        ? createPortal(
            <FullscreenDialog open title={label} onClose={() => setOpen(false)} width="full" id="bf-launcher" closeLabel={closeLabel}>
              {panel}
            </FullscreenDialog>,
            host,
          )
        : null}
    </div>
  );
}
