import { useSyncExternalStore } from "react";

/** 境目（rem・ブラウザの既定 16px で計る） */
export const BF_BREAKPOINTS = { tablet: 40, desktop: 64 } as const;

export type BfTier = "phone" | "tablet" | "desktop";

/** 段ごとの media query（CSS と同じ書き方） */
export const BF_TIER_QUERY: Readonly<Record<BfTier, string>> = {
  phone: `(max-width: ${BF_BREAKPOINTS.tablet - 0.01}rem)`,
  tablet: `(min-width: ${BF_BREAKPOINTS.tablet}rem) and (max-width: ${BF_BREAKPOINTS.desktop - 0.01}rem)`,
  desktop: `(min-width: ${BF_BREAKPOINTS.desktop}rem)`,
};

/** 指で触る端末（押す所を 44px に保つ） */
export const BF_COARSE_POINTER_QUERY = "(pointer: coarse)";

/** 幅（CSS px）→ 段（16px = 1rem で計る） */
export function bfTier(widthPx: number): BfTier {
  if (widthPx < BF_BREAKPOINTS.tablet * 16) return "phone";
  if (widthPx < BF_BREAKPOINTS.desktop * 16) return "tablet";
  return "desktop";
}

function currentTier(): BfTier {
  if (window.matchMedia(BF_TIER_QUERY.phone).matches) return "phone";
  if (window.matchMedia(BF_TIER_QUERY.tablet).matches) return "tablet";
  return "desktop";
}

function subscribe(onChange: () => void): () => void {
  const lists = (Object.values(BF_TIER_QUERY) as string[]).map((q) => window.matchMedia(q));
  for (const l of lists) l.addEventListener("change", onChange);
  return () => {
    for (const l of lists) l.removeEventListener("change", onChange);
  };
}

/**
 * 今の段。サーバーと最初の描画（hydration）では null（幅が分からない）。null の間は CSS の形に任せ、
 * 段で中身を出し分けるものは出さない（描いたあとに出す）
 */
export function useBfTier(): BfTier | null {
  return useSyncExternalStore(subscribe, currentTier, () => null);
}
