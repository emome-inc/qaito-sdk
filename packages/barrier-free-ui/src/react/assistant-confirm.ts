
/** 確かめが出てから返事を受け付けるまでの間（ミリ秒） */
export const ASSISTANT_ACTION_GUARD_MS = 600;

/** 確かめが出たときに、フォーカスをどうするか */
export function confirmFocusPlan(focusInsideAssistant: boolean, stopsOnly = false, typing = false): "focus-group" | "announce" | "none" {
  if (stopsOnly) return focusInsideAssistant && !typing ? "focus-group" : "none";
  return focusInsideAssistant ? "focus-group" : "announce";
}

/**
 * 返事を受け付けない間を始め直す鍵。返事のボタンが無ければ空（確かめではない）。
 * 指示の ID（confirmKey）があればそれで、無ければ文とボタンの名前で見分ける（同じ文の別の指示は ID で見分ける・dev-C の審査）
 */
export function confirmResetKey(b: { readonly confirmKey?: string | undefined; readonly text: string; readonly labels: readonly string[]; readonly stopsOnly?: boolean }): string {
  if (b.labels.length === 0) return "";
  if (b.stopsOnly) return "stops";
  return b.confirmKey ? `id:${b.confirmKey}` : `text:${b.text}\u0000${b.labels.join("\u0000")}`;
}

/** 返事のボタンを今受け付けるか（出た時刻から ASSISTANT_ACTION_GUARD_MS の間は受け付けない。止めるボタン = stops はいつでも受け付ける） */
export function acceptsAction(shownAt: number, now: number, stops = false): boolean {
  return stops || now - shownAt >= ASSISTANT_ACTION_GUARD_MS;
}
