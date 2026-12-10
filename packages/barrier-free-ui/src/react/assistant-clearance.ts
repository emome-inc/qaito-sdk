"use client";

import { useEffect, useState } from "react";

/** 右下のキャラクターの幅のめやす（姿と周りの余白・吹き出しは別）。これより右にかかる物だけ避ける */
export const ASSISTANT_CLEAR_WIDTH = 160;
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

/**
 * `selectors` に当たる物を測って、右下のキャラクターを避ける高さを返す（Assistant の bottomOffset に渡す）。
 * 画面が移ったとき（`where`）・幅が変わったとき・測る物の高さが変わったときに測り直す。物は画面の移り変わりのあとに出るので、少し遅れても 1 回測る
 */
export function useAssistantClearance(selectors: readonly string[], where: string): number {
  const [offset, setOffset] = useState(0);
  const key = selectors.join(",");
  useEffect(() => {
    const els = () => (key ? [...document.querySelectorAll<HTMLElement>(key)] : []);
    const measure = () => setOffset(assistantBottomOffset(els().map((el) => el.getBoundingClientRect()), { width: window.innerWidth, height: window.innerHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    for (const el of els()) ro.observe(el);
    const late = window.setTimeout(() => {
      for (const el of els()) ro.observe(el);
      measure();
    }, 300);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { capture: true, passive: true });
    return () => {
      ro.disconnect();
      window.clearTimeout(late);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, { capture: true });
    };
  }, [key, where]);
  return offset;
}
