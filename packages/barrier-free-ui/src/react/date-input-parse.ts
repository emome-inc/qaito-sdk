import { ymd } from "./date-ymd";

export type DateInputRead =
  | { readonly kind: "empty" }
  | { readonly kind: "ok"; readonly value: string }
  /** 和暦の字（昭和・S32 など）が入っている */
  | { readonly kind: "era" }
  /** 形は日付だが、その日が無い（2/30 など） */
  | { readonly kind: "impossible"; readonly y: number; readonly m: number; readonly d: number }
  /** 日付として読めない */
  | { readonly kind: "unreadable" };

/** 元号の字・頭文字（M T S H R + 数字）。読まずに「西暦で」と知らせる */
const ERA = /[明大昭平令]|元年|^[MTSHRmtshr]\s*\d/;

const PATTERNS: readonly RegExp[] = [
  /^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/,
  /^(\d{4})年(\d{1,2})月(\d{1,2})日?$/,
  /^(\d{4})(\d{2})(\d{2})$/,
];

/** 打った字を読む（全角は NFKC で半角に・空白は除く） */
export function readDateInput(text: string): DateInputRead {
  const t = text.normalize("NFKC").replace(/\s+/g, "");
  if (t === "") return { kind: "empty" };
  if (ERA.test(t)) return { kind: "era" };
  for (const re of PATTERNS) {
    const m = re.exec(t);
    if (!m) continue;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const at = new Date(Date.UTC(y, mo - 1, d));
    if (mo < 1 || mo > 12 || d < 1 || at.getUTCFullYear() !== y || at.getUTCMonth() !== mo - 1 || at.getUTCDate() !== d) {
      return { kind: "impossible", y, m: mo, d };
    }
    return { kind: "ok", value: ymd(y, mo, d) };
  }
  return { kind: "unreadable" };
}

/** 「1957年3月23日」（読み取った日付の表示・読み上げ） */
export function dateInputLabel(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? `${Number(m[1])}年${Number(m[2])}月${Number(m[3])}日` : "";
}

/** 欄に戻す字（「1957/3/23」・暦で選んだとき・外から値が来たとき） */
export function dateInputText(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? `${Number(m[1])}/${Number(m[2])}/${Number(m[3])}` : "";
}
