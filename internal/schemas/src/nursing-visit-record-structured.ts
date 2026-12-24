import { z } from "zod";
import { NURSING_VISIT_RECORD_CELLS, printedChars } from "./nursing-paper-limits";

/** 記録書Ⅱの選択肢。画面・録音・帳票の正本。未入力はキーを持たず、「なし」と区別する。 */
export const NURSING_OBSERVATION_ITEMS = {
  consciousness: {
    label: "意識状態",
    options: {
      clear: "清明",
      drowsy: "傾眠",
      confused: "混乱",
      stupor: "昏迷",
      coma: "昏睡",
    },
  },
  edema: { label: "浮腫", options: { true: "あり", false: "なし" } },
  sleep: {
    label: "睡眠",
    options: {
      sound: "熟睡",
      normal: "普通",
      light: "浅い",
      insomnia: "不眠",
      frequent_waking: "頻回覚醒",
      reversed: "昼夜逆転",
    },
  },
  stoolCount: { label: "排便回数", unit: "回", min: 0, max: 20 },
  lastStoolDate: { label: "最終排便日" },
  stoolForm: {
    label: "便性状",
    options: {
      hard: "硬便",
      normal: "普通便",
      soft: "軟便",
      muddy: "泥状便",
      watery: "水様便",
    },
  },
  bowelSounds: {
    label: "腸蠕動音",
    options: {
      good: "良好",
      sluggish: "緩慢",
      weak: "微弱",
      hyperactive: "亢進",
    },
  },
  urineCount: { label: "排尿回数", unit: "回", min: 0, max: 50 },
  urineVolumeMl: { label: "尿量", unit: "mL", min: 0, max: 5000 },
  fluidIntakeMl: { label: "水分量", unit: "mL", min: 0, max: 5000 },
  choking: { label: "むせ込み", options: { true: "あり", false: "なし" } },
  pressureUlcerScore: { label: "褥瘡スコア" },
} as const;
const enumOf = <T extends Record<string, string>>(o: T) =>
  z.enum(Object.keys(o) as [keyof T & string, ...(keyof T & string)[]]);
export const nursingObservationSchemas = {
  consciousness: enumOf(NURSING_OBSERVATION_ITEMS.consciousness.options),
  edema: z.boolean(),
  sleep: z.array(enumOf(NURSING_OBSERVATION_ITEMS.sleep.options)).max(6),
  stoolCount: z.number().int().min(0).max(20),
  lastStoolDate: z.string().date(),
  stoolForm: enumOf(NURSING_OBSERVATION_ITEMS.stoolForm.options),
  bowelSounds: enumOf(NURSING_OBSERVATION_ITEMS.bowelSounds.options),
  urineCount: z.number().int().min(0).max(50),
  urineVolumeMl: z.number().int().min(0).max(5000),
  fluidIntakeMl: z.number().int().min(0).max(5000),
  choking: z.boolean(),
  pressureUlcerScore: z.string().trim().min(1).max(40),
};
export const NURSING_CARE_FIELDS = {
  careDailyLiving: "生活援助",
  careExcretion: "排泄援助",
  careTreatment: "処置",
  careRehab: "リハビリ",
  careGuidance: "指導",
  careManagement: "管理",
} as const;
export type NursingCareField = keyof typeof NURSING_CARE_FIELDS;
export const NURSING_CARE_ITEMS = {
  hygiene: { label: "清拭・入浴・整容等", field: "careDailyLiving" },
  mealAssist: { label: "食事介助", field: "careDailyLiving" },
  environment: { label: "環境整備", field: "careDailyLiving" },
  medicationAssist: { label: "服薬介助", field: "careDailyLiving" },
  excretionAssist: { label: "排泄介助", field: "careExcretion" },
  medicalProcedure: { label: "医療の実施", field: "careTreatment" },
  rehabilitation: { label: "リハビリテーション", field: "careRehab" },
  guidance: { label: "指導", field: "careGuidance" },
  management: { label: "管理", field: "careManagement" },
} as const;
export const nursingCareItemSchemas = {
  hygiene: z.literal(true),
  mealAssist: z.literal(true),
  environment: z.literal(true),
  medicationAssist: z
    .object({ settingDays: z.number().int().min(1).max(60).optional() })
    .strict(),
  excretionAssist: z.literal(true),
  medicalProcedure: z.literal(true),
  rehabilitation: z.literal(true),
  guidance: z.literal(true),
  management: z.literal(true),
};
export function optionalShape<T extends Record<string, z.ZodType>>(schemas: T) {
  return Object.fromEntries(
    Object.entries(schemas).map(([k, v]) => [k, v.optional()]),
  ) as { [K in keyof T]: z.ZodOptional<T[K]> };
}
export const nursingVisitStructuredSchema = z
  .object({
    other: z.string().optional(),
    observation: z
      .object(optionalShape(nursingObservationSchemas))
      .strict()
      .default({}),
    care: z.object(optionalShape(nursingCareItemSchemas)).strict().default({}),
  })
  .strict();
export type NursingVisitStructured = z.infer<
  typeof nursingVisitStructuredSchema
>;
export type NursingObservation = NursingVisitStructured["observation"];
export type NursingStructuredCare = NursingVisitStructured["care"];
export function readVisitStructured(value: unknown): NursingVisitStructured {
  const p = nursingVisitStructuredSchema.safeParse(value ?? {});
  return p.success ? p.data : { observation: {}, care: {} };
}
export function observationValueText(
  key: keyof NursingObservation,
  value: unknown,
): string {
  const item = NURSING_OBSERVATION_ITEMS[key];
  if ("options" in item) {
    const options = item.options as Record<string, string>;
    return (Array.isArray(value) ? value : [value])
      .map((v) => options[String(v)] ?? "")
      .filter(Boolean)
      .join("・");
  }
  return `${value}${"unit" in item ? item.unit : ""}`;
}
export function observationText(observation: NursingObservation = {}): string {
  return (
    Object.keys(NURSING_OBSERVATION_ITEMS) as (keyof NursingObservation)[]
  )
    .flatMap((k) => {
      const v = observation[k];
      if (v === undefined || (Array.isArray(v) && !v.length)) return [];
      const value = observationValueText(k, v);
      return [`${NURSING_OBSERVATION_ITEMS[k].label} ${value}`];
    })
    .join("、");
}
export function composeVisitCondition(
  condition: string,
  observation?: NursingObservation,
): string {
  const text = observationText(observation);
  if (!text) return condition;
  const prefix = `［観察］${text}。`;
  if (/^\s*O[)）]/m.test(condition))
    return condition.replace(/^(\s*O[)）])/m, (mark) => `${mark}${prefix}`);
  const before = condition.search(/^\s*[AP][)）]/m);
  return before < 0
    ? [condition.trim(), `O）${prefix}`].filter(Boolean).join("\n")
    : `${condition.slice(0, before).trimEnd()}\nO）${prefix}\n${condition.slice(before)}`.trim();
}
export function careItemText(
  key: keyof NursingStructuredCare,
  care: NursingStructuredCare,
): string {
  const value = care[key];
  if (!value) return "";
  return (
    NURSING_CARE_ITEMS[key].label +
    (typeof value === "object" && value.settingDays
      ? `（セッティング ${value.settingDays}日分）`
      : "")
  );
}
export function composeVisitCare(
  texts: Partial<Record<NursingCareField, string | null | undefined>>,
  care: NursingStructuredCare = {},
): Record<NursingCareField, string> {
  return Object.fromEntries(
    (Object.keys(NURSING_CARE_FIELDS) as NursingCareField[]).map((field) => {
      const labels = (
        Object.keys(NURSING_CARE_ITEMS) as (keyof NursingStructuredCare)[]
      )
        .filter((k) => NURSING_CARE_ITEMS[k].field === field)
        .map((k) => careItemText(k, care))
        .filter(Boolean);
      return [
        field,
        `${labels.length ? `${labels.join("、")}。` : ""}${texts[field] ?? ""}`,
      ];
    }),
  ) as Record<NursingCareField, string>;
}
const COPY_OBSERVATIONS = [
  "consciousness",
  "edema",
  "sleep",
  "stoolForm",
  "bowelSounds",
  "choking",
  "pressureUlcerScore",
] as const;
export type PreviousNursingVisitRecord = Partial<
  Record<NursingCareField, string | null>
> & { id: string; serviceDate: string; structured: NursingVisitStructured };
/** コピーする材料だけを返す。回数・量・日付は API の応答にも含めない。 */
export function copyablePrevious(
  previous: PreviousNursingVisitRecord,
): PreviousNursingVisitRecord {
  const structured = readVisitStructured(previous.structured);
  return {
    id: previous.id,
    serviceDate: previous.serviceDate,
    ...Object.fromEntries(
      Object.keys(NURSING_CARE_FIELDS).map((k) => [
        k,
        previous[k as NursingCareField] ?? null,
      ]),
    ),
    structured: {
      ...(structured.other !== undefined ? { other: structured.other } : {}),
      care: structured.care,
      observation: Object.fromEntries(
        COPY_OBSERVATIONS.filter(
          (k) => structured.observation[k] !== undefined,
        ).map((k) => [k, structured.observation[k]]),
      ),
    },
  };
}
/** AI の印で値を比較するための表現。false と 0 も空欄にはしない。 */
export const structuredDraftValue = (value: unknown): string =>
  value === undefined ? "" : JSON.stringify(value);

/** raw SQL で読んだ文にも、画面と同じ観察事項・ケア項目を含める。 */
export function composedVisitContent(row: Record<string, unknown>) {
  const structured = readVisitStructured(row.structured);
  const texts = Object.fromEntries(
    Object.keys(NURSING_CARE_FIELDS).map((k) => [
      k,
      typeof row[k] === "string" ? row[k] : "",
    ]),
  );
  return {
    condition: composeVisitCondition(
      String(row.condition ?? ""),
      structured.observation,
    ),
    ...composeVisitCare(texts, structured.care),
  };
}

/** 精神科の様式で「その他」の枠に入る看護の欄（処置は「医療の実施」の枠） */
export const PSYCHIATRIC_OTHER_CARE_FIELDS = ["careDailyLiving", "careExcretion", "careRehab", "careGuidance", "careManagement"] as const;

type CareTexts = Partial<Record<NursingCareField, string | null | undefined>>;
const careLine = (texts: CareTexts, key: NursingCareField) => {
  const text = (texts[key] ?? "").trim();
  return text ? [`${NURSING_CARE_FIELDS[key]}：${text}`] : [];
};
/** 普通の様式の「実施した看護・リハの内容」の枠に印刷する文（6 欄を「名前：文」で改行してつなぐ）。印刷と検査で同じもの */
export const visitCareCellText = (composedCare: CareTexts): string =>
  (Object.keys(NURSING_CARE_FIELDS) as NursingCareField[]).flatMap((k) => careLine(composedCare, k)).join("\n");
/** 精神科の様式の「医療の実施」の枠に印刷する文（処置の列） */
export const psychiatricMedicalCellText = (composedCare: CareTexts): string => (composedCare.careTreatment ?? "").trim();
/** 精神科の様式の「その他」の枠の、看護の 5 欄の行（「名前：文」） */
export const psychiatricOtherCareLines = (composedCare: CareTexts): string[] =>
  PSYCHIATRIC_OTHER_CARE_FIELDS.flatMap((k) => careLine(composedCare, k));
/** 精神科の様式の「その他」の枠に印刷する文 = 看護の 5 欄の行 + 区分・体重・2・3 回目の測定の行（印刷と検査で同じ） */
export const psychiatricOtherCellText = (careLines: readonly string[], extraLines: readonly string[]): string =>
  [...careLines, ...extraLines].filter(Boolean).join("\n");

export type VisitCellKey = "condition" | "care" | "remarks" | "observation" | "medical" | "other";
export type VisitCellUsage = { cell: VisitCellKey; used: number; max: number };

/**
 * 記録書Ⅱの枠ごとの、印刷したときの字数と上限。入力に渡された枠だけ返す（更新は部分更新）。
 * 精神科の「その他」は、利用者が字数で調整できない行（`extraLines` = 区分・体重・2・3 回目の測定）を
 * 枠から先に引き、残りを上限にする（used は看護の 5 欄の分。最後の行は改行で閉じて数える）。
 */
export function visitCellUsage(
  variant: "general" | "psychiatric",
  input: { other?: string; condition?: string; care?: CareTexts; comment?: string | null; extraLines?: readonly string[] },
): VisitCellUsage[] {
  const out: VisitCellUsage[] = [];
  const add = (cell: VisitCellKey, text: string, spec: { perLine: number; limit: number }, reserved = 0) =>
    out.push({ cell, used: printedChars(text, spec.perLine), max: Math.max(0, spec.limit - reserved) });
  if (variant === "psychiatric") {
    const c = NURSING_VISIT_RECORD_CELLS.psychiatric;
    if (input.condition !== undefined) add("observation", input.condition, c.observation);
    if (input.care !== undefined) {
      add("medical", psychiatricMedicalCellText(input.care), c.medical);
      const extras = (input.extraLines ?? []).filter(Boolean);
      const lines = psychiatricOtherCareLines(input.care);
      const reserved = extras.length ? printedChars(extras.join("\n"), c.other.perLine) : 0;
      add("other", lines.join("\n") + (lines.length && extras.length ? "\n" : ""), c.other, reserved);
    }
    if (input.comment !== undefined) add("remarks", input.comment ?? "", c.remarks);
    return out;
  }
  const c = NURSING_VISIT_RECORD_CELLS.general;
  if (input.other !== undefined) {
    const extras = (input.extraLines ?? []).filter(Boolean);
    const text = input.other.trim();
    const reserved = extras.length ? printedChars(extras.join("\n"), c.other.perLine) : 0;
    add("other", text + (text && extras.length ? "\n" : ""), c.other, reserved);
  }
  if (input.condition !== undefined) add("condition", input.condition, c.condition);
  if (input.care !== undefined) add("care", visitCareCellText(input.care), c.care);
  if (input.comment !== undefined) add("remarks", input.comment ?? "", c.remarks);
  return out;
}
