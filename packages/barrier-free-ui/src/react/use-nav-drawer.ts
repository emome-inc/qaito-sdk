
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { FOCUSABLE_SELECTOR, handleFullscreenDialogKey } from "./fullscreen-dialog-keys";

export type NavDrawer = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** 引き出しの id（≡ の aria-controls） */
  id: string;
  drawerRef: RefObject<HTMLDivElement | null>;
  buttonRef: RefObject<HTMLButtonElement | null>;
};

export function useNavDrawer(narrow: string): NavDrawer {
  const [open, setOpen] = useState(false);
  const id = useId();
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const drawer = drawerRef.current;
    const btn = buttonRef.current;
    const close = () => setOpen(false);
    const focusables = () =>
      [btn, ...Array.from(drawer?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? [])].filter(
        (el): el is HTMLElement => !!el && el.getClientRects().length > 0,
      );
    const start = drawer?.querySelector<HTMLElement>('[aria-current="page"]');
    (start && start.getClientRects().length > 0 ? start : focusables()[1])?.focus();

    const onKey = (e: KeyboardEvent) =>
      handleFullscreenDialogKey(e, { focusables: focusables(), active: document.activeElement, onClose: close });
    const onClick = (e: MouseEvent) => {
      const path = e.composedPath();
      if (!(drawer && path.includes(drawer)) && !(btn && path.includes(btn))) close();
    };
    const media = window.matchMedia(narrow);
    const onWidth = () => {
      if (!media.matches) close();
    };
    const nav = (window as unknown as { navigation?: EventTarget }).navigation;
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    media.addEventListener("change", onWidth);
    window.addEventListener("popstate", close);
    nav?.addEventListener("navigate", close);
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      media.removeEventListener("change", onWidth);
      window.removeEventListener("popstate", close);
      nav?.removeEventListener("navigate", close);
      html.style.overflow = prevOverflow;
      const active = document.activeElement;
      if (!active || active === document.body || (drawer && drawer.contains(active))) btn?.focus();
    };
  }, [open, narrow]);

  return { open, setOpen, id, drawerRef, buttonRef };
}
