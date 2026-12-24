"use client";

import { useEffect, useState } from "react";

/** 右下のキャラクターの幅のめやす（姿 100px と左に並ぶボタン 2 つ・右の端の余白。吹き出しは別）。これより右にかかる物だけ避ける */
export const ASSISTANT_CLEAR_WIDTH = 240;
/** 避ける物の上に空ける隙間 */
const ASSISTANT_CLEAR_GAP = 8;
/** 画面の下からこの距離までに下の端がある物を「下に張り付いている」と見る */
const ASSISTANT_BOTTOM_BAND = 120;

/**
 * 右下のキャラクターを、下に張り付く物の上へ避ける高さ（px）。
 * キャラクターの幅に横がかかり、下の端が画面の下に近い（張り付いている）物だけを見る。無ければ 0
 */
export function assistantBottomOffset(
  boxes: readonly { readonly top: number; readonly bottom: number; readonly right: number }[],
  viewport: { readonly width: number; readonly height: number },
): number {
  let offset = 0;
  for (const b of boxes) {
    const reachesDock = b.right > viewport.width - ASSISTANT_CLEAR_WIDTH;
    const atBottom = viewport.height - b.bottom < ASSISTANT_BOTTOM_BAND;
    if (reachesDock && atBottom && b.top < viewport.height) offset = Math.max(offset, Math.round(viewport.height - b.top + ASSISTANT_CLEAR_GAP));
  }
  return offset;
}

/** 見張りに要る物（ブラウザの window。単体テストは偽物を渡す） */
export type ClearanceWindow = {
  readonly innerWidth: number;
  readonly innerHeight: number;
  readonly document: { readonly body: unknown; querySelectorAll(selectors: string): ArrayLike<{ getBoundingClientRect(): { top: number; bottom: number; right: number } }> };
  readonly MutationObserver: new (cb: () => void) => { observe(target: unknown, opts: { childList: boolean; subtree: boolean }): void; disconnect(): void };
  readonly ResizeObserver: new (cb: () => void) => { observe(target: unknown): void; disconnect(): void };
  requestAnimationFrame(cb: () => void): number;
  cancelAnimationFrame(id: number): void;
  setTimeout(cb: () => void, ms: number): number;
  clearTimeout(id: number): void;
  addEventListener(type: string, cb: () => void, opts?: unknown): void;
  removeEventListener(type: string, cb: () => void, opts?: unknown): void;
};

export function watchAssistantClearance(win: ClearanceWindow, selectors: readonly string[], onOffset: (offset: number) => void): () => void {
  const key = selectors.join(",");
  if (!key) {
    onOffset(0);
    return () => {};
  }
  const els = () => Array.from(win.document.querySelectorAll(key));
  let last = -1;
  const measure = () => {
    const next = assistantBottomOffset(
      els().map((el) => el.getBoundingClientRect()),
      { width: win.innerWidth, height: win.innerHeight },
    );
    if (next !== last) {
      last = next;
      onOffset(next);
    }
  };
  let watched: unknown[] = [];
  const ro = new win.ResizeObserver(measure);
  const rewatch = () => {
    const now = els();
    if (now.length === watched.length && now.every((el, i) => el === watched[i])) return false;
    ro.disconnect();
    for (const el of now) ro.observe(el);
    watched = now;
    return true;
  };
  rewatch();
  measure();
  let frame: number | null = null;
  const mo = new win.MutationObserver(() => {
    if (frame !== null) return;
    frame = win.requestAnimationFrame(() => {
      frame = null;
      if (rewatch()) measure();
    });
  });
  mo.observe(win.document.body, { childList: true, subtree: true });
  const late = win.setTimeout(() => {
    rewatch();
    measure();
  }, 300);
  win.addEventListener("resize", measure);
  win.addEventListener("scroll", measure, { capture: true, passive: true });
  return () => {
    mo.disconnect();
    ro.disconnect();
    if (frame !== null) win.cancelAnimationFrame(frame);
    win.clearTimeout(late);
    win.removeEventListener("resize", measure);
    win.removeEventListener("scroll", measure, { capture: true });
  };
}

/**
 * `selectors` に当たる物を測って、右下のキャラクターを避ける高さを返す（Assistant の bottomOffset に渡す）。
 * 画面が移ったとき（`where`）に見張りを付け直す。見張りの中身は watchAssistantClearance
 */
export function useAssistantClearance(selectors: readonly string[], where: string): number {
  const [offset, setOffset] = useState(0);
  const key = selectors.join(",");
  useEffect(() => watchAssistantClearance(window as unknown as ClearanceWindow, key ? [key] : [], setOffset), [key, where]);
  return offset;
}
