import { NURSING_RECORD_VALIDATION_MESSAGES as M } from "./nursing-visit-record-validation-messages";
import { NURSING_VISIT_RECORD_LIMITS } from "./nursing-paper-limits";
import { visitCellUsage, type VisitCellKey } from "./nursing-visit-record-structured";
import { VITAL_INPUT_RANGES } from "./vitals";
import { isPlannedEndValid, timeToSeconds } from "./schedule-visits";

export const NURSING_CARE_KEYS = [
  "careDailyLiving",
  "careExcretion",
  "careTreatment",
  "careRehab",
  "careGuidance",
  "careManagement",
] as const;
export type NursingCareKey = (typeof NURSING_CARE_KEYS)[number];
export const NURSING_VITAL_NUMBER_KEYS = [
  "tempCelsius",
  "bpSystolic",
  "bpDiastolic",
  "respiratoryRate",
  "pulse",
  "spo2",
  "weightKg",
  "bloodGlucose",
] as const;
export type NursingVitalNumberKey = (typeof NURSING_VITAL_NUMBER_KEYS)[number];
/** 小数を受ける測定（ほかは整数） */
const DECIMAL_VITALS: readonly NursingVitalNumberKey[] = ["tempCelsius", "weightKg"];

/** 欄のキー。`vitals.{測定の番号(0 始まり)}.{項目}`・`care.{看護の欄}` を含む */
export type NursingRecordFieldKey =
  | "actualStart"
  | "actualEnd"
  | "timeReason"
  | "providers"
  | "condition"
  | "soap"
  | "care"
  | "careTotal"
  | "careOther"
  | "other"
  | `care.${NursingCareKey}`
  | `vitals.${number}.${string}`
  | "gaf"
  | "comment";

export type NursingRecordIssue = { field: NursingRecordFieldKey; message: string; severity: "error" | "warning" };

/** 実績の時刻の限度（予定との差・この時間を超える訪問への注意） */
export const VISIT_TIME_DEVIATION_MINUTES = 10;
export const LONG_VISIT_HOURS = 4;
export const TIME_REASON_MAX = 500;
export const LUNG_NOTE_MAX = 100;
const SOAP = ["S", "O", "A", "P"] as const;

/** 予定の終わり（日本時間）がまだ来ていないか。終了の時刻が無ければ false */
export function isBeforePlannedVisitEnd(
  visit: { serviceDate: string; plannedEndTime: string | null; plannedEndsNextDay: boolean },
  now = Date.now(),
): boolean {
  const endTime = visit.plannedEndTime;
  if (!endTime) return false;
  const end = Date.parse(`${visit.serviceDate}T${endTime.slice(0, 5)}:00+09:00`);
  return end + (visit.plannedEndsNextDay ? 86_400_000 : 0) > now;
}

/** 予定と実績の開始・終了のずれの大きい方（分）。終了は両方あるときだけ比べる */
export function visitActualOffsetMinutes(
  planned: { plannedStartTime: string; plannedEndTime: string | null; plannedEndsNextDay: boolean },
  actual: { actualStartTime: string; actualEndTime?: string | null; actualEndsNextDay: boolean },
): number {
  const start = timeToSeconds(actual.actualStartTime);
  const startOffset = Math.abs(start - timeToSeconds(planned.plannedStartTime));
  if (!planned.plannedEndTime || !actual.actualEndTime) return startOffset / 60;
  const end = timeToSeconds(actual.actualEndTime) + (actual.actualEndsNextDay ? 86_400 : 0);
  const plannedEnd = timeToSeconds(planned.plannedEndTime) + (planned.plannedEndsNextDay ? 86_400 : 0);
  return Math.max(startOffset, Math.abs(end - plannedEnd)) / 60;
}

/** 測定 1 回ぶんの入力。値は文字（画面）でも数（サーバー）でもよい */
export type NursingVitalRowInput = {
  /** 測定時刻（HH:mm）。undefined = 見ない（保存済みで変えていない測定）・空 = 未入力 */
  time?: string | null;
  values: Partial<Record<NursingVitalNumberKey, string | number | null | undefined>>;
  /** 不整脈・副雑音などの値や測定不可の印があるか（値の欄が空でも空の行にしない） */
  hasOtherValue?: boolean;
  lungAdventitious?: boolean | null;
  lungAdventitiousNote?: string | null;
  /** 保存済みの測定（空でも無視しない） */
  saved?: boolean;
};

export type NursingRecordValidationInput = {
  other?: string;
  /** 実績の時刻。無ければ（利用予定に書けない人）見ない */
  actual?: { start: string | null; end: string | null; endsNextDay: boolean; reason: string | null };
  /** 予定との照合（画面だけが渡す。サーバーは実績の確定の口が同じ決まりで断る） */
  schedule?: { serviceDate: string; plannedStart: string; plannedEnd: string | null; plannedEndsNextDay: boolean };
  now?: number;
  /** 担当の主担当の人数。無ければ見ない */
  primaryCount?: number;
  /** 利用者の状態（S・O・A・P の文と観察事項を合わせたもの） */
  condition?: string;
  /** 看護 6 欄（観察事項・ケアの項目を合わせたもの） */
  care?: Partial<Record<NursingCareKey, string | null>>;
  comment?: string | null;
  /** 「その他」の枠のうち、字数で調整できない行。様式に応じた `visitPaperGeneralExtras` / `visitPaperPsychiatricExtras` の値。無ければ引かない */
  printExtras?: readonly string[];
  gaf?: string | number | null;
  /** 精神科の訪問で、その月の最初の訪問か（GAF が空なら注意） */
  gafExpected?: boolean;
  vitals?: NursingVitalRowInput[];
};

const blank = (v: unknown) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");
const timeOk = (t: string) => /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(t);
const minutesOf = (t: string) => timeToSeconds(t) / 60;

/** 空の測定行（値が 1 つも無く、保存済みでもない）。時刻の検査より先に除く */
export function isEmptyVitalRow(row: NursingVitalRowInput): boolean {
  return !row.saved && !row.hasOtherValue && !row.lungAdventitiousNote && NURSING_VITAL_NUMBER_KEYS.every((k) => blank(row.values[k]));
}

export function missingSoapMarks(condition: string): string[] {
  return SOAP.filter((mark) => !new RegExp(`^\\s*${mark}[)）]`, "m").test(condition));
}

export function validateNursingVisitRecord(
  input: NursingRecordValidationInput,
  /** variant: 紙の様式。精神科は文言の欄名だけ変える（規則は同じ） */
  opts: { mode: "draft" | "final"; variant?: "general" | "psychiatric" },
): NursingRecordIssue[] {
  const final = opts.mode === "final";
  const psychiatric = opts.variant === "psychiatric";
  const usage = visitCellUsage(psychiatric ? "psychiatric" : "general", { other: input.other, condition: input.condition, care: input.care, comment: input.comment, extraLines: input.printExtras });
  const cellOver = (...cells: VisitCellKey[]) => usage.find((u) => cells.includes(u.cell) && u.used > u.max);
  const out: NursingRecordIssue[] = [];
  const add = (field: NursingRecordFieldKey, message: string, severity: "error" | "warning" = "error") =>
    out.push({ field, message, severity });

  const a = input.actual;
  let startMin: number | null = null;
  let endMin: number | null = null;
  if (a) {
    const start = a.start?.trim() || null;
    const end = a.end?.trim() || null;
    if (start && !timeOk(start)) add("actualStart", M.timeFormat);
    if (end && !timeOk(end)) add("actualEnd", M.timeFormat);
    const startValid = !!start && timeOk(start);
    const endValid = !!end && timeOk(end);
    if (final && !start) add("actualStart", M.actualStartRequired);
    if (final && !end) add("actualEnd", M.actualEndRequired);
    if (!final && end && !start) add("actualStart", M.actualStartRequired);
    if (startValid && endValid) {
      if (timeToSeconds(end!) === timeToSeconds(start!)) add("actualEnd", M.endEqualsStart);
      else if (!isPlannedEndValid(start!, end!, a.endsNextDay)) add("actualEnd", M.endBeforeStart);
      else {
        startMin = minutesOf(start!);
        endMin = minutesOf(end!) + (a.endsNextDay || timeToSeconds(end!) < timeToSeconds(start!) ? 1440 : 0);
        if (final && endMin - startMin > LONG_VISIT_HOURS * 60) add("actualEnd", M.longVisit(LONG_VISIT_HOURS), "warning");
      }
    } else if (startValid) startMin = minutesOf(start!);
    if ((a.reason ?? "").length > TIME_REASON_MAX) add("timeReason", M.timeReasonTooLong(TIME_REASON_MAX));
    const s = input.schedule;
    if (final && s && startValid && endValid && !out.some((i) => i.severity === "error" && (i.field === "actualStart" || i.field === "actualEnd"))) {
      if (isBeforePlannedVisitEnd({ serviceDate: s.serviceDate, plannedEndTime: end, plannedEndsNextDay: a.endsNextDay }, input.now))
        add("actualEnd", M.notEnded(end!.slice(0, 5)));
      else if (
        visitActualOffsetMinutes(
          { plannedStartTime: s.plannedStart, plannedEndTime: s.plannedEnd, plannedEndsNextDay: s.plannedEndsNextDay },
          { actualStartTime: start!, actualEndTime: end, actualEndsNextDay: a.endsNextDay },
        ) >= VISIT_TIME_DEVIATION_MINUTES &&
        !(a.reason ?? "").trim()
      )
        add("timeReason", M.timeReasonRequired);
    }
  }

  if (final && input.primaryCount !== undefined && input.primaryCount < 1) add("providers", M.primaryRequired);

  if (input.condition !== undefined) {
    const condition = input.condition;
    const over = cellOver("observation", "condition");
    if (over) add("condition", M.cellTooLong(psychiatric ? "観察記録" : "利用者の状態", over.max));
    if (final) {
      if (!condition.trim()) add("condition", M.conditionRequired);
      else {
        const missing = missingSoapMarks(condition);
        if (missing.length) add("soap", M.soapMarksMissing(missing));
      }
    }
  }

  if (input.care !== undefined) {
    const texts = NURSING_CARE_KEYS.map((k) => input.care?.[k] ?? "");
    for (const key of NURSING_CARE_KEYS)
      if ((input.care[key] ?? "").length > NURSING_VISIT_RECORD_LIMITS.careTotal) add(`care.${key}`, M.careTooLong(NURSING_VISIT_RECORD_LIMITS.careTotal));
    if (psychiatric) {
      const medical = cellOver("medical");
      if (medical) add("care.careTreatment", M.cellTooLong("医療の実施", medical.max));
      const other = cellOver("other");
      if (other) add("careOther", M.cellTooLong("その他", other.max, (input.printExtras ?? []).length > 0));
    } else {
      const care = cellOver("care");
      if (care) add("careTotal", M.cellTooLong("実施した看護・リハの内容", care.max));
    }
    if (final && !texts.some((t) => t.trim())) add("care", opts.variant === "psychiatric" ? M.careRequiredPsychiatric : M.careRequired);
  }

  if (!psychiatric) {
    const other = cellOver("other");
    if (other) add("other", M.cellTooLong("その他", other.max, (input.printExtras ?? []).length > 0));
  }

  if (input.vitals) {
    let previous: { index: number; minutes: number } | null = null;
    input.vitals.forEach((row, index) => {
      if (isEmptyVitalRow(row)) return;
      for (const key of NURSING_VITAL_NUMBER_KEYS) {
        const raw = row.values[key];
        if (blank(raw)) continue;
        const n = typeof raw === "number" ? raw : Number(String(raw).trim());
        const range = VITAL_INPUT_RANGES[key];
        const decimal = DECIMAL_VITALS.includes(key);
        const field = `vitals.${index}.${key}` as NursingRecordFieldKey;
        if (!Number.isFinite(n)) add(field, M.vitalNotNumber);
        else if (!decimal && !Number.isInteger(n)) add(field, M.vitalInteger);
        else if (n < range.min || n > range.max) add(field, M.vitalRange(range.min, range.max, decimal));
      }
      const sys = blank(row.values.bpSystolic) ? NaN : Number(row.values.bpSystolic);
      const dia = blank(row.values.bpDiastolic) ? NaN : Number(row.values.bpDiastolic);
      if (Number.isFinite(sys) && Number.isFinite(dia) && sys <= dia) add(`vitals.${index}.bpDiastolic`, M.bpOrder);
      if (row.lungAdventitiousNote) {
        if (row.lungAdventitious !== true) add(`vitals.${index}.lungAdventitiousNote`, M.lungNoteNeedsAdventitious);
        else if (row.lungAdventitiousNote.length > LUNG_NOTE_MAX) add(`vitals.${index}.lungAdventitiousNote`, M.lungNoteTooLong(LUNG_NOTE_MAX));
      }
      const time = row.time;
      if (time !== undefined && blank(time)) add(`vitals.${index}.time`, index === 0 && !row.saved ? M.firstVitalStartRequired : M.vitalTimeRequired);
      if (time && !blank(time)) {
        if (!timeOk(time)) add(`vitals.${index}.time`, M.timeFormat);
        else {
          let minutes = minutesOf(time);
          if (startMin !== null && endMin !== null && endMin > 1440 && minutes < startMin) minutes += 1440;
          if (final && previous && minutes <= previous.minutes) add(`vitals.${index}.time`, M.vitalTimeOrder(previous.index + 1));
          if (final && startMin !== null && endMin !== null && index > 0 && (minutes < startMin || minutes > endMin))
            add(`vitals.${index}.time`, M.vitalTimeOutside, "warning");
          previous = { index, minutes };
        }
      }
    });
  }

  const remarksOver = cellOver("remarks");
  if (remarksOver) add("comment", M.cellTooLong("備考", remarksOver.max));
  if (input.gaf !== undefined) {
    if (!blank(input.gaf)) {
      const n = typeof input.gaf === "number" ? input.gaf : Number(String(input.gaf).trim());
      if (!Number.isInteger(n) || n < 0 || n > 100) add("gaf", M.gafInteger);
    } else if (final && input.gafExpected) add("gaf", M.gafMissing, "warning");
  }
  return out;
}

export const isRecordError = (i: NursingRecordIssue) => i.severity === "error";
