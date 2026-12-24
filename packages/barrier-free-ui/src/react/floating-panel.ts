"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { clipBounds } from "./clip-bounds";

type Box = { top: number; bottom: number; left: number; right: number };

/** 欄と一覧のあいだ・一覧と画面の端のあいだに空ける分（px） */
const GAP = 4;
const EDGE = 8;

/** 置き場所を決める（DOM に触れない計算）。`view` は見えている画面の範囲。top / bottom はどちらか片方だけ使う */
export function computePanelPlacement({ anchor, panel, view, prefer = "down" }: {
  anchor: Box;
  panel: { width: number; height: number };
  view: Box;
  prefer?: "down" | "up";
}): { up: boolean; left: number; maxHeight: number | null } {
  const below = view.bottom - anchor.bottom - GAP - EDGE;
  const above = anchor.top - view.top - GAP - EDGE;
  const up = prefer === "up" ? panel.height <= above || above >= below : panel.height > below && above > below;
  const room = Math.max(up ? above : below, 0);
  const fitsStart = anchor.left + panel.width <= view.right - EDGE;
  const left = fitsStart ? anchor.left : anchor.right - panel.width;
  return {
    up,
    left: Math.max(view.left + EDGE, Math.min(left, view.right - EDGE - panel.width)),
    maxHeight: panel.height > room ? room : null,
  };
}

/** 見えている画面の範囲（画面のキーボードが出ている間は、その上だけ） */
function viewBox(): Box {
  const v = window.visualViewport;
  if (!v) return { top: 0, left: 0, right: window.innerWidth, bottom: window.innerHeight };
  return { top: v.offsetTop, left: v.offsetLeft, right: v.offsetLeft + v.width, bottom: v.offsetTop + v.height };
}

/** 開いた一覧（`popover="manual"` と class `bf-floating` を付ける）を欄に合わせて最前面に置く */
export function useFloatingPanel({ open, anchorRef, panelRef, prefer, onAway }: {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLElement | null>;
  prefer?: "down" | "up";
  /** 欄がスクロールで見えなくなった */
  onAway: () => void;
}) {
  const away = useRef(onAway);
  useEffect(() => {
    away.current = onAway;
  });

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!open || !anchor || !panel) return;

    const place = () => {
      const a = anchor.getBoundingClientRect();
      panel.style.setProperty("--bf-anchor-w", `${a.width}px`);
      panel.style.maxHeight = "";
      const p = computePanelPlacement({ anchor: a, panel: { width: panel.offsetWidth, height: panel.offsetHeight }, view: viewBox(), prefer });
      panel.style.left = `${p.left}px`;
      panel.style.top = p.up ? "auto" : `${a.bottom + GAP}px`;
      panel.style.bottom = p.up ? `${document.documentElement.clientHeight - a.top + GAP}px` : "auto";
      if (p.maxHeight !== null) panel.style.maxHeight = `${p.maxHeight}px`;
    };
    panel.showPopover?.();
    place();

    const onMove = (e: Event) => {
      if (e.target instanceof Node && panel.contains(e.target)) return;
      const a = anchor.getBoundingClientRect();
      const clip = clipBounds(anchor);
      if (a.bottom <= clip.top || a.top >= clip.bottom) away.current();
      else place();
    };
    const view = window.visualViewport;
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    view?.addEventListener("resize", onMove);
    view?.addEventListener("scroll", onMove);
    return () => {
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
      view?.removeEventListener("resize", onMove);
      view?.removeEventListener("scroll", onMove);
    };
  }, [open, prefer, anchorRef, panelRef]);
}
