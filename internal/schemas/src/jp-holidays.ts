
const SPECIAL_HOLIDAYS: ReadonlySet<string> = new Set(
  ([
    [1959, 4, 10],
    [1989, 2, 24],
    [1990, 11, 12],
    [1993, 6, 9],
    [2019, 5, 1],
    [2019, 10, 22],
  ] as const).map(([y, m, d]) => ymd(y, m, d)),
);

const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function ymd(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** 0 = 日曜（UTC の暦で曜日だけを見る。時刻・時差は関係しない） */
function weekday(y: number, m: number, d: number): number {
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** その月の第 n 月曜の日 */
function nthMonday(y: number, m: number, n: number): number {
  const first = weekday(y, m, 1);
  const firstMonday = 1 + ((8 - first) % 7);
  return firstMonday + (n - 1) * 7;
}

/** 春分・秋分の日（3 月 / 9 月の日）。近似式（1900〜2150 年） */
function equinoxDay(y: number, kind: "vernal" | "autumnal"): number | null {
  let base: number;
  let from: number;
  if (y >= 1900 && y <= 1979) {
    base = kind === "vernal" ? 20.8357 : 23.2588;
    from = 1983;
  } else if (y >= 1980 && y <= 2099) {
    base = kind === "vernal" ? 20.8431 : 23.2488;
    from = 1980;
  } else if (y >= 2100 && y <= 2150) {
    base = kind === "vernal" ? 21.851 : 24.2488;
    from = 1980;
  } else {
    return null;
  }
  return Math.floor(base + 0.242194 * (y - from) - Math.floor((y - from) / 4));
}

/** 国民の祝日（第 2 条）だけの一覧。振替休日・国民の休日は含まない */
function nationalHolidays(y: number): Set<string> {
  const s = new Set<string>();
  const add = (m: number, d: number) => s.add(ymd(y, m, d));

  add(1, 1);
  add(1, y >= 2000 ? nthMonday(y, 1, 2) : 15);
  if (y >= 1967) add(2, 11);
  if (y >= 2020) add(2, 23);
  const vernal = equinoxDay(y, "vernal");
  if (vernal !== null) add(3, vernal);
  add(4, 29);
  add(5, 3);
  if (y >= 2007) add(5, 4);
  add(5, 5);

  if (y === 2020) add(7, 23);
  else if (y === 2021) add(7, 22);
  else if (y >= 2003) add(7, nthMonday(y, 7, 3));
  else if (y >= 1996) add(7, 20);

  if (y === 2020) add(8, 10);
  else if (y === 2021) add(8, 8);
  else if (y >= 2016) add(8, 11);

  if (y >= 2003) add(9, nthMonday(y, 9, 3));
  else if (y >= 1966) add(9, 15);

  const autumnal = equinoxDay(y, "autumnal");
  if (autumnal !== null) add(9, autumnal);

  if (y === 2020) add(7, 24);
  else if (y === 2021) add(7, 23);
  else if (y >= 2000) add(10, nthMonday(y, 10, 2));
  else if (y >= 1966) add(10, 10);

  add(11, 3);
  add(11, 23);
  if (y >= 1989 && y <= 2018) add(12, 23);

  for (const day of SPECIAL_HOLIDAYS) if (day.startsWith(`${y}-`)) s.add(day);
  return s;
}

/** 1 日後。振替・国民の休日が年をまたぐことはないので、呼び側で同じ年かを見る */
function nextDay(y: number, m: number, d: number): [number, number, number] {
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()];
}

const cache = new Map<number, ReadonlySet<string>>();

/** その年の休日（国民の祝日 + 振替休日 + 国民の休日）の一覧 */
function holidaysOf(y: number): ReadonlySet<string> {
  const hit = cache.get(y);
  if (hit) return hit;
  const national = nationalHolidays(y);
  const all = new Set(national);

  for (const day of national) {
    const [, mm, dd] = day.split("-").map(Number) as [number, number, number];
    if (weekday(y, mm, dd) !== 0) continue;
    if (day < "1973-04-12") continue;
    let [ny, nm, nd] = nextDay(y, mm, dd);
    if (y >= 2007) {
      while (national.has(ymd(ny, nm, nd))) [ny, nm, nd] = nextDay(ny, nm, nd);
    } else if (national.has(ymd(ny, nm, nd))) {
      continue;
    }
    if (ny === y) all.add(ymd(ny, nm, nd));
  }

  if (y >= 1986) {
    for (const day of national) {
      const [, mm, dd] = day.split("-").map(Number) as [number, number, number];
      const [ny, nm, nd] = nextDay(y, mm, dd);
      const [ay, am, ad] = nextDay(ny, nm, nd);
      const mid = ymd(ny, nm, nd);
      if (ny !== y || national.has(mid)) continue;
      if (!national.has(ymd(ay, am, ad))) continue;
      if (y < 2007 && weekday(ny, nm, nd) === 0) continue;
      all.add(mid);
    }
  }

  cache.set(y, all);
  return all;
}

/**
 * その日（`YYYY-MM-DD`・JST の暦日）が祝日法の休日（国民の祝日・振替休日・国民の休日）か。
 * 土日そのものは休日ではない（日曜の祝日は true）。形の合わない文字列・1949 年より前は false。
 */
export function isJpHoliday(date: string): boolean {
  const m = YMD_RE.exec(date);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 1949) return false;
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCMonth() + 1 !== mo || t.getUTCDate() !== d) return false;
  return holidaysOf(y).has(date);
}
