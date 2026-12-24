import { addDays, parseYmd, weekdayOf, WEEKDAY_JA } from "./date-ymd";

/** 週の始まり。 */
export type WeekStartsOn = "monday" | "sunday";

/** 暦の見出しの曜日（月曜始まり）。 */
export const WEEKDAYS = ["月", "火", "水", "木", "金", "土", "日"];

/** 暦の見出しの曜日（週の始まりから並べる）。 */
export function weekdayHeaders(startsOn: WeekStartsOn = "monday"): readonly string[] {
  return startsOn === "monday" ? WEEKDAYS : WEEKDAY_JA;
}

/** その日を含む週の月曜。 */
export function mondayOf(ymd: string): string {
  return addDays(ymd, -((weekdayOf(ymd) + 6) % 7));
}

/** その日を含む週の始まりの日。 */
export function weekStartOf(ymd: string, startsOn: WeekStartsOn = "monday"): string {
  return startsOn === "monday" ? mondayOf(ymd) : addDays(ymd, -weekdayOf(ymd));
}

/** 年月を n か月ずらす。 */
export function shiftMonth(ym: string, n: number): string {
  const [y, m] = ym.split("-").map(Number);
  const total = y * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export function shortDayLabel(ymd: string, thisYear: string): string {
  const p = parseYmd(ymd);
  if (!p) return ymd;
  const md = `${p.m}/${p.d}`;
  return `${ymd.slice(0, 4) === thisYear ? md : `${ymd.slice(0, 4)}/${md}`}（${WEEKDAY_JA[weekdayOf(ymd)]}）`;
}

export function monthDay(ymd: string): string {
  const [, m, d] = ymd.split("-");
  return `${Number(m)}/${Number(d)}`;
}
