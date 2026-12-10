
export const WEEKDAY_JA = ["日", "月", "火", "水", "木", "金", "土"];

export function parseYmd(v: string | undefined): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v ?? "");
  if (!m) return null;
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

export function ymd(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** YYYY-MM-DD に日数を足す（月・年をまたぐ） */
export function addDays(v: string, days: number): string {
  const p = parseYmd(v);
  if (!p) return v;
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
  return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function weekdayOf(v: string): number {
  const p = parseYmd(v);
  return p ? new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() : 0;
}

export function todayLocal(): string {
  const n = new Date();
  return ymd(n.getFullYear(), n.getMonth() + 1, n.getDate());
}
