"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** 閉じるときの引っ込める時間（peek-panel.css の bf-peek-out と同じ） */
const CLOSE_MS = 150;

export type PeekPanelProps = {
  open: boolean;
  onClose: () => void;
  /** パネルの読み上げ名（例「利用者の詳細」） */
  label: string;
  title?: ReactNode;
  /** 上の帯の操作（全画面で開く・編集する・この利用者を選択 等）。title があるときは右（閉じるの左）、無いときは左 */
  toolbar?: ReactNode;
  /** 閉じるボタンの読み上げ名 */
  closeLabel?: string;
  /** 押して開いたときに滑って出すか（URL を直に開いた・中身の入れ替えでは false にする） */
  animateIn?: boolean;
  /** 下に固定する操作（主ボタン 等）。本文だけがスクロールする */
  footer?: ReactNode;
  children?: ReactNode;
};

/** パネルの外で開いているメニュー・ダイアログ（その Esc はそちらのもの） */
function inOtherPopup(el: Element | null, panel: HTMLElement | null): boolean {
  const pop = el?.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], dialog');
  return !!pop && !(panel && panel.contains(pop));
}

export function PeekPanel({ open, onClose, label, title, toolbar, closeLabel = "閉じる", animateIn = true, footer, children }: PeekPanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const [closing, setClosing] = useState(false);
  const timer = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [open]);

  const close = useCallback(() => {
    if (timer.current !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onCloseRef.current();
      return;
    }
    setClosing(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setClosing(false);
      onCloseRef.current();
    }, CLOSE_MS);
  }, []);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (inOtherPopup(document.activeElement, panelRef.current)) return;
      e.preventDefault();
      close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;
  return (
    <aside
      ref={panelRef}
      className="bf-peek"
      aria-label={label}
      tabIndex={-1}
      data-motion={closing ? "out" : animateIn ? "in" : undefined}
    >
      <div className={`bf-peek__bar${title ? " bf-peek__bar--titled" : ""}`}>
        {title ? <h2 className="bf-peek__title">{title}</h2> : null}
        {toolbar}
        <button type="button" className="bf-peek__close" aria-label={closeLabel} title={closeLabel} onClick={close}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <div className="bf-peek__body">{children}</div>
      {footer ? <div className="bf-peek__footer">{footer}</div> : null}
    </aside>
  );
}
