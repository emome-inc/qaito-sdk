"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AppShellPins } from "./PinnedTabs";
import { navPinKeys, pinKeysToSave } from "./pinned-tabs";
import type { SidebarSection } from "./Sidebar";

export type SavedPins = { keys: readonly string[]; notice: string | null; change: (keys: string[]) => void };

const NOTICE_MS = 8000;

/** `save` は保存できたら true。呼んだ順に 1 つずつ終わること（Next.js の Server Action はそうなる）。`failedText` は断られたときの知らせ */
export function useSavedPins(initial: readonly string[], save: (keys: string[]) => Promise<boolean>, failedText: string): SavedPins {
  const [keys, setKeys] = useState<readonly string[]>(initial);
  const [notice, setNotice] = useState<string | null>(null);
  const saved = useRef<readonly string[]>(initial);
  const turn = useRef(0);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(t);
  }, [notice]);

  const change = useCallback(
    (next: string[]) => {
      const mine = ++turn.current;
      setKeys(next);
      setNotice(null);
      void save(next)
        .catch(() => false)
        .then((ok) => {
          if (ok) saved.current = next;
          else if (mine === turn.current) {
            setKeys(saved.current);
            setNotice(failedText);
          }
        });
    },
    [save, failedText],
  );
  return useMemo(() => ({ keys, notice, change }), [keys, notice, change]);
}

/** シェルに渡す `pins` にする。`all` は事業所・権限で絞る前のナビ（無くなった画面と、隠れているだけの画面を見分ける） */
export function savedPinsOf(
  state: SavedPins,
  { nav, all, max, saveMax }: { nav: readonly SidebarSection[]; all: Parameters<typeof navPinKeys>[0]; max: number; saveMax: number },
): AppShellPins {
  return {
    keys: state.keys,
    max,
    notice: state.notice,
    onChange: (keys) => {
      const shown = navPinKeys(nav.flatMap((s) => [s, ...(s.subsections ?? [])]));
      state.change(pinKeysToSave(keys, [...navPinKeys(all), ...shown], shown, saveMax));
    },
  };
}
