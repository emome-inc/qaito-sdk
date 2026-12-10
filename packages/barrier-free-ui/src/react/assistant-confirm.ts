
/** 確かめが出てから返事を受け付けるまでの間（ミリ秒） */
export const ASSISTANT_ACTION_GUARD_MS = 600;

/** 確かめが出たときに、フォーカスをどうするか */
export function confirmFocusPlan(focusInsideAssistant: boolean): "focus-group" | "announce" {
  return focusInsideAssistant ? "focus-group" : "announce";
}

/**
 * 返事を受け付けない間を始め直す鍵。返事のボタンが無ければ空（確かめではない）。
 * 指示の ID（confirmKey）があればそれで、無ければ文とボタンの名前で見分ける（同じ文の別の指示は ID で見分ける・dev-C の審査）
 */
export function confirmResetKey(b: { readonly confirmKey?: string | undefined; readonly text: string; readonly labels: readonly string[] }): string {
  if (b.labels.length === 0) return "";
  return b.confirmKey ? `id:${b.confirmKey}` : `text:${b.text}\u0000${b.labels.join("\u0000")}`;
}

/** 返事のボタンを今受け付けるか（出た時刻から ASSISTANT_ACTION_GUARD_MS の間は受け付けない） */
export function acceptsAction(shownAt: number, now: number): boolean {
  return now - shownAt >= ASSISTANT_ACTION_GUARD_MS;
}
