
/** 日をずらす */
export function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 月をずらした月の 1 日 */
export function addMonths(ymd: string, months: number): string {
  const [y, m] = ymd.split("-").map((v) => Number(v));
  const d = new Date(Date.UTC(y, m - 1 + months, 1));
  return d.toISOString().slice(0, 10);
}

/** その日を含む週の日曜日 */
export function weekStartOf(ymd: string): string {
  return addDays(ymd, -new Date(`${ymd}T00:00:00Z`).getUTCDay());
}

/** 月の格子の範囲（その月を含む週の日曜〜最後の週の土曜） */
export function monthGridRange(ymd: string): { from: string; to: string } {
  const first = `${ymd.slice(0, 7)}-01`;
  const last = addDays(addMonths(first, 1), -1);
  return { from: weekStartOf(first), to: addDays(weekStartOf(last), 6) };
}

const JST_DATE = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const JST_TIME = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tokyo",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** 日本の暦の日（`YYYY-MM-DD`） */
export function jstDate(d: Date): string {
  return JST_DATE.format(d);
}

/** 日本の壁時計の分（0〜1439） */
export function jstMinutes(d: Date): number {
  const [h, m] = JST_TIME.format(d)
    .split(":")
    .map((v) => Number(v));
  return h * 60 + m;
}
