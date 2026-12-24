export const OFFICE_NUMBER_PATTERN = "[0-9]{2}[0-9A-HJ-NPR-Z][0-9]{7}";

export const OFFICE_NUMBER_CHECK_PATTERN = `^${OFFICE_NUMBER_PATTERN}$`;

export const OFFICE_NUMBER_RE = new RegExp(OFFICE_NUMBER_CHECK_PATTERN);

export const OFFICE_NUMBER_HINT = "10 桁。3 桁目だけは英字のこともあります（総合事業の A など）";
export const OFFICE_NUMBER_MESSAGE = "事業所番号は 10 桁で入力してください（数字。3 桁目だけは英字も使えます）";

export function isOfficeNumber(value: string | null | undefined): value is string {
  return typeof value === "string" && OFFICE_NUMBER_RE.test(value);
}

/** 全角を半角に、英字を大文字にし、空白とハイフンを除く（形が合うかは見ない） */
export function normalizeOfficeNumber(value: string): string {
  return value
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[\s\-‐−–－ー]/g, "")
    .toUpperCase();
}
