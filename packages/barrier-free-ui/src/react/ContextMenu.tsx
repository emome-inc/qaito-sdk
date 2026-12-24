"use client";

/**
 * ContextMenu — 右クリックした所に出すメニュー。項目と見た目は `MenuButton` と同じもの。
 *
 * - 右クリックだけの操作を作らない: 出すのは、同じ画面のボタン（「その他の操作」等）からもできることだけ
 *   （右クリックを知らない人・指で触る端末の人が、できることを失わないように）
 * - 開閉は呼ぶ側が持つ。`onContextMenu` で `contextMenuPoint(e)` を覚えて描き、`onClose` で消す。
 *   開いたまま別の所を右クリックしたら出し直すよう、開くたびに `key` を変える
 * - キーボード: Shift+F10・メニューキーで開く（ブラウザが同じイベントを出す）。上下・Home・End で動き、Esc・Tab で閉じて元へ戻る
 */

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { MENU_PANEL_SIZE, MenuItemList, type MenuButtonItem } from "./MenuButton";
import { placeMenu, pointFor, type ContextMenuPoint } from "./context-menu-position";

export type { ContextMenuPoint };

/** `onContextMenu` のイベントから、メニューを出す位置を決める */
export function contextMenuPoint(e: MouseEvent<HTMLElement>): ContextMenuPoint {
  const el = e.target instanceof Element ? e.target : e.currentTarget;
  return pointFor({ x: e.clientX, y: e.clientY }, el.getBoundingClientRect());
}

export function ContextMenu({
  at,
  items,
  ariaLabel,
  onClose,
}: {
  /** 出す位置（画面基準） */
  at: ContextMenuPoint;
  items: MenuButtonItem[];
  /** メニューの読み上げ名（何への操作か） */
  ariaLabel: string;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const enabledItems = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? []);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const { width, height } = panel.getBoundingClientRect();
    setPos(placeMenu(at, { width, height }, { width: window.innerWidth, height: window.innerHeight }));
  }, [at]);

  const placed = pos !== null;
  useEffect(() => {
    if (!placed) return;
    if (!openerRef.current && document.activeElement instanceof HTMLElement) openerRef.current = document.activeElement;
    panelRef.current?.focus({ preventScroll: true });
  }, [placed]);

  useEffect(() => {
    function onOutside(e: Event) {
      if (e.target instanceof Node && panelRef.current?.contains(e.target)) return;
      onCloseRef.current();
    }
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("scroll", onOutside, true);
    window.addEventListener("resize", onOutside);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("scroll", onOutside, true);
      window.removeEventListener("resize", onOutside);
    };
  }, []);

  /** 閉じる前に元の要素へ戻す（続けて開くダイアログが、閉じたあとの戻し先としてそこを覚える） */
  function close() {
    openerRef.current?.focus({ preventScroll: true });
    onClose();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    const list = enabledItems();
    if (list.length === 0) return;
    const i = list.findIndex((el) => el === document.activeElement);
    const next =
      e.key === "ArrowDown" ? (i + 1) % list.length
      : e.key === "ArrowUp" ? (i <= 0 ? list.length - 1 : i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? list.length - 1
      : null;
    if (next === null) return;
    e.preventDefault();
    list[next]?.focus();
  }

  return (
    <div
      ref={panelRef}
      className="bf-avatarmenu__panel bf-contextmenu"
      role="menu"
      aria-label={ariaLabel}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{
        ...MENU_PANEL_SIZE,
        position: "fixed",
        top: pos?.top ?? 0,
        left: pos?.left ?? 0,
        insetInlineEnd: "auto",
        visibility: pos ? "visible" : "hidden",
      }}
    >
      <MenuItemList
        items={items}
        onPick={(it) => {
          close();
          it.onClick();
        }}
      />
    </div>
  );
}
