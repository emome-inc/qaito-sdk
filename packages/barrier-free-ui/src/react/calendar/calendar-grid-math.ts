
import { addDays, jstDate, jstMinutes } from "./calendar-dates";

/** 吸着の幅（分） */
export const SNAP_MINUTES = 15;
/** 1 日の分 */
export const DAY_MINUTES = 1440;
/** 新しく作るときの既定の長さ（分）・押しただけのとき */
export const DEFAULT_DURATION = 60;

/** JST の日付 + 分（0〜1440）→ ISO 8601（+09:00）。1440 は翌日の 0:00 */
export function isoAt(ymd: string, minutes: number): string {
  const day =
    minutes >= DAY_MINUTES
      ? addDays(ymd, Math.floor(minutes / DAY_MINUTES))
      : ymd;
  const m = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return `${day}T${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00+09:00`;
}

/** ISO 8601 → JST の日付と分 */
export function jstParts(iso: string): { ymd: string; minutes: number } {
  const d = new Date(iso);
  return { ymd: jstDate(d), minutes: jstMinutes(d) };
}

/** 分 → 「9:30」 */
export function minutesLabel(minutes: number): string {
  const m = Math.max(0, Math.min(DAY_MINUTES, minutes));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

/** 吸着（近い方へ） */
export const snap = (minutes: number, step = SNAP_MINUTES): number =>
  Math.round(minutes / step) * step;
/** 吸着（切り下げ。押した位置のマスの頭） */
export const snapDown = (minutes: number, step = SNAP_MINUTES): number =>
  Math.floor(minutes / step) * step;

export const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

/** 時刻のある予定が、その日の格子のどこにかかるか（分）。かからなければ null。日をまたぐ予定は日ごとに切る */
export function segmentOn(
  startsAt: string,
  endsAt: string,
  ymd: string,
): {
  start: number;
  end: number;
  startsBefore: boolean;
  endsAfter: boolean;
} | null {
  const s = jstParts(startsAt);
  const e = jstParts(endsAt);
  const endYmd = e.minutes === 0 && e.ymd > s.ymd ? addDays(e.ymd, -1) : e.ymd;
  const endMin = e.minutes === 0 && e.ymd > s.ymd ? DAY_MINUTES : e.minutes;
  if (ymd < s.ymd || ymd > endYmd) return null;
  const start = ymd === s.ymd ? s.minutes : 0;
  const end = ymd === endYmd ? endMin : DAY_MINUTES;
  if (end <= start) return null;
  return { start, end, startsBefore: ymd !== s.ymd, endsAfter: ymd !== endYmd };
}

/**
 * 重なる予定を横に分ける（Google と同じ: 重なりの塊ごとに、空いている一番左の列へ）。
 * 返すのは各予定の列（col）と、その塊の列の数（cols）。並びは入力と同じ。
 */
export function layoutColumns<T extends { start: number; end: number }>(
  items: readonly T[],
): { item: T; col: number; cols: number }[] {
  const order = items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => a.item.start - b.item.start || b.item.end - a.item.end);
  const out: { item: T; col: number; cols: number }[] = new Array(items.length);
  let cluster: { idx: number; col: number }[] = [];
  let colEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const cols = Math.max(1, colEnds.length);
    for (const c of cluster)
      out[c.idx] = { item: items[c.idx], col: c.col, cols };
    cluster = [];
    colEnds = [];
  };
  for (const { item, i } of order) {
    if (item.start >= clusterEnd) flush();
    let col = colEnds.findIndex((end) => end <= item.start);
    if (col < 0) {
      col = colEnds.length;
      colEnds.push(item.end);
    } else {
      colEnds[col] = item.end;
    }
    cluster.push({ idx: i, col });
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  flush();
  return out;
}

/** 終日の予定を週の段に並べる（日をまたぐ予定は横に伸ばす）。`row` は上からの段、`from` / `to` は days の添字（両端を含む） */
export function layoutAllDay<T extends { startDate: string; endDate: string }>(
  items: readonly T[],
  days: readonly string[],
): { item: T; row: number; from: number; to: number }[] {
  const first = days[0];
  const last = days[days.length - 1];
  const placed: { item: T; row: number; from: number; to: number }[] = [];
  const rowsEnd: number[] = [];
  const visible = items
    .filter((it) => it.endDate >= first && it.startDate <= last)
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        b.endDate.localeCompare(a.endDate),
    );
  for (const item of visible) {
    const from = Math.max(
      0,
      days.indexOf(item.startDate < first ? first : item.startDate),
    );
    const to = Math.max(
      from,
      days.indexOf(item.endDate > last ? last : item.endDate),
    );
    let row = rowsEnd.findIndex((end) => end < from);
    if (row < 0) {
      row = rowsEnd.length;
      rowsEnd.push(to);
    } else {
      rowsEnd[row] = to;
    }
    placed.push({ item, row, from, to });
  }
  return placed;
}

/** 日付の差（日） */
export function daysBetween(a: string, b: string): number {
  return Math.round(
    (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000,
  );
}

/** 時刻のある予定を、日と分だけずらした新しい開始・終了 */
export function shiftTimed(
  startsAt: string,
  endsAt: string,
  dayDelta: number,
  minuteDelta: number,
): { startsAt: string; endsAt: string } {
  const ms = (dayDelta * DAY_MINUTES + minuteDelta) * 60_000;
  const moved = (iso: string) => {
    const p = jstParts(new Date(Date.parse(iso) + ms).toISOString());
    return isoAt(p.ymd, p.minutes);
  };
  return { startsAt: moved(startsAt), endsAt: moved(endsAt) };
}

/** 終わりだけをずらす（長さの変更）。短くても吸着の 1 マスは残す */
export function resizeTimed(
  startsAt: string,
  endsAt: string,
  minuteDelta: number,
): { startsAt: string; endsAt: string } {
  const min = Date.parse(startsAt) + SNAP_MINUTES * 60_000;
  const next = Math.max(min, Date.parse(endsAt) + minuteDelta * 60_000);
  const p = jstParts(new Date(next).toISOString());
  return { startsAt, endsAt: isoAt(p.ymd, p.minutes) };
}

/** 終日の予定を日だけずらす */
export function shiftAllDay(
  startDate: string,
  endDate: string,
  dayDelta: number,
): { startDate: string; endDate: string } {
  return {
    startDate: addDays(startDate, dayDelta),
    endDate: addDays(endDate, dayDelta),
  };
}
