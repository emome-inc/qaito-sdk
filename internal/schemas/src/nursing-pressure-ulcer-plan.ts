import { z } from "zod";
import { bedriddenValues } from "./clinical-record";

export const NURSING_PRESSURE_ULCER_FORM_ID = "jokuso_kango_keikakusho";

/** 部位（様式の並び） */
export const pressureUlcerSites = ["sacrum", "ischium", "coccyx", "ilium", "trochanter", "heel", "other"] as const;
export type PressureUlcerSite = (typeof pressureUlcerSites)[number];
export const pressureUlcerSiteLabels: Record<PressureUlcerSite, string> = {
  sacrum: "仙骨部", ischium: "坐骨部", coccyx: "尾骨部", ilium: "腸骨部", trochanter: "大転子部", heel: "踵部", other: "その他",
};

/** 危険因子（様式の並び）。基本的動作能力の 2 つは できる / できない、残りは なし / あり */
export const pressureUlcerAbilityRisks = ["turnInBed", "sitPosture"] as const;
export const pressureUlcerPresenceRisks = ["boneProminence", "contracture", "nutrition", "moisture", "edema", "skinTear"] as const;
export const pressureUlcerRiskLabels: Record<(typeof pressureUlcerAbilityRisks)[number] | (typeof pressureUlcerPresenceRisks)[number], string> = {
  turnInBed: "ベッド上 自力体位変換",
  sitPosture: "イス上 坐位姿勢の保持、除圧",
  boneProminence: "病的骨突出",
  contracture: "関節拘縮",
  nutrition: "栄養状態低下",
  moisture: "皮膚湿潤（多汗、尿失禁、便失禁）",
  edema: "皮膚の脆弱性（浮腫）",
  skinTear: "皮膚の脆弱性（スキン－テアの保有、既往）",
};

/** DESIGN-R 2020 の項目と選択肢（様式の「(点)」）。深さは合計点に入れない。3C と 3 はどちらも 3 点 */
export const pressureUlcerDesignR = {
  depth: ["0", "1", "2", "3", "4", "5", "DTI", "U"],
  exudate: ["0", "1", "3", "6"],
  size: ["0", "3", "6", "8", "9", "12", "15"],
  inflammation: ["0", "1", "3C", "3", "9"],
  granulation: ["0", "1", "3", "4", "5", "6"],
  necrosis: ["0", "3", "6"],
  pocket: ["0", "6", "9", "12", "24"],
} as const;
export type PressureUlcerDesignRItem = keyof typeof pressureUlcerDesignR;
export const pressureUlcerDesignRItems = Object.keys(pressureUlcerDesignR) as PressureUlcerDesignRItem[];
export const pressureUlcerDesignRLabels: Record<PressureUlcerDesignRItem, string> = {
  depth: "深さ", exudate: "滲出液", size: "大きさ", inflammation: "炎症・感染", granulation: "肉芽形成", necrosis: "壊死組織", pocket: "ポケット",
};
/** 選択肢の説明（様式の文言を短くしたもの） */
export const pressureUlcerDesignROptionLabels: Record<PressureUlcerDesignRItem, Record<string, string>> = {
  depth: { "0": "皮膚損傷・発赤なし", "1": "持続する発赤", "2": "真皮までの損傷", "3": "皮下組織までの損傷", "4": "皮下組織をこえる損傷", "5": "関節腔・体腔に至る損傷", DTI: "深部損傷褥瘡（DTI）疑い", U: "深さ判定が不能" },
  exudate: { "0": "なし", "1": "少量（毎日の交換を要しない）", "3": "中等量（1日1回の交換）", "6": "多量（1日2回以上の交換）" },
  size: { "0": "皮膚損傷なし", "3": "4未満", "6": "4以上16未満", "8": "16以上36未満", "9": "36以上64未満", "12": "64以上100未満", "15": "100以上" },
  inflammation: { "0": "局所の炎症徴候なし", "1": "局所の炎症徴候あり", "3C": "臨界的定着疑い", "3": "局所の明らかな感染徴候あり", "9": "全身的影響あり" },
  granulation: { "0": "治癒・浅い・DTI 疑い", "1": "創面の90%以上", "3": "50%以上90%未満", "4": "10%以上50%未満", "5": "10%未満", "6": "全く形成されていない" },
  necrosis: { "0": "なし", "3": "柔らかい壊死組織あり", "6": "硬く厚い密着した壊死組織あり" },
  pocket: { "0": "なし", "6": "4未満", "9": "4以上16未満", "12": "16以上36未満", "24": "36以上" },
};

/** 看護計画の 4 欄（圧迫・ズレ力はベッド上とイス上の 2 つ） */
export const pressureUlcerCareKeys = ["pressureBed", "pressureChair", "skin", "nutrition", "rehab"] as const;
export type PressureUlcerCareKey = (typeof pressureUlcerCareKeys)[number];
export const pressureUlcerCareLabels: Record<PressureUlcerCareKey, string> = {
  pressureBed: "圧迫、ズレ力の排除（ベッド上）",
  pressureChair: "圧迫、ズレ力の排除（イス上）",
  skin: "スキンケア",
  nutrition: "栄養状態改善",
  rehab: "リハビリテーション",
};

export const NURSING_PRESSURE_ULCER_LIMITS = {
  otherSite: 6,
  care: { units: 47, lines: { pressureBed: 6, pressureChair: 4, skin: 4, nutrition: 4, rehab: 4 } as Record<PressureUlcerCareKey, number> },
} as const;

/** 全角 1・半角 0.5 で数えた 1 行の幅を超えたら折り返す、として行数を数える（空の行も 1 行） */
export function pressureUlcerLineCount(text: string, units: number): number {
  if (!text) return 0;
  return text.split("\n").reduce((n, line) => {
    const width = Array.from(line).reduce((w, ch) => w + (/[\x00-\x7f｡-ﾟ]/.test(ch) ? 0.5 : 1), 0);
    return n + Math.max(1, Math.ceil(width / units));
  }, 0);
}

const presenceSchema = z.object({
  has: z.enum(["none", "present"]).nullable().default(null),
  sites: z.array(z.enum(pressureUlcerSites)).max(pressureUlcerSites.length).default([]),
  otherSite: z.string().trim().max(NURSING_PRESSURE_ULCER_LIMITS.otherSite).default(""),
});
const ability = z.enum(["can", "cannot"]).nullable().default(null);
const presence = z.enum(["none", "present"]).nullable().default(null);
const careText = (key: PressureUlcerCareKey) =>
  z.string().max((NURSING_PRESSURE_ULCER_LIMITS.care.units + 1) * NURSING_PRESSURE_ULCER_LIMITS.care.lines[key]).default("")
    .refine((v) => pressureUlcerLineCount(v, NURSING_PRESSURE_ULCER_LIMITS.care.units) <= NURSING_PRESSURE_ULCER_LIMITS.care.lines[key], {
      message: `${pressureUlcerCareLabels[key]}は${NURSING_PRESSURE_ULCER_LIMITS.care.lines[key]}行（1 行 ${NURSING_PRESSURE_ULCER_LIMITS.care.units} 字）までです`,
    });
const designROption = <T extends readonly string[]>(values: T) => z.enum(values as unknown as [T[number], ...T[number][]]).nullable().default(null);

export const nursingPressureUlcerContentSchema = z.object({
  formRevision: z.literal("r8").default("r8"),
  current: presenceSchema.default({ has: null, sites: [], otherSite: "" }),
  past: presenceSchema.default({ has: null, sites: [], otherSite: "" }),
  independence: z.enum(bedriddenValues).nullable().default(null),
  risk: z.object({
    turnInBed: ability, sitPosture: ability,
    boneProminence: presence, contracture: presence, nutrition: presence, moisture: presence, edema: presence, skinTear: presence,
  }).default({ turnInBed: null, sitPosture: null, boneProminence: null, contracture: null, nutrition: null, moisture: null, edema: null, skinTear: null }),
  designR: z.object({
    depth: designROption(pressureUlcerDesignR.depth),
    exudate: designROption(pressureUlcerDesignR.exudate),
    size: designROption(pressureUlcerDesignR.size),
    inflammation: designROption(pressureUlcerDesignR.inflammation),
    granulation: designROption(pressureUlcerDesignR.granulation),
    necrosis: designROption(pressureUlcerDesignR.necrosis),
    pocket: designROption(pressureUlcerDesignR.pocket),
  }).default({ depth: null, exudate: null, size: null, inflammation: null, granulation: null, necrosis: null, pocket: null }),
  care: z.object({
    pressureBed: careText("pressureBed"), pressureChair: careText("pressureChair"),
    skin: careText("skin"), nutrition: careText("nutrition"), rehab: careText("rehab"),
  }).default({ pressureBed: "", pressureChair: "", skin: "", nutrition: "", rehab: "" }),
});
export type NursingPressureUlcerContent = z.infer<typeof nursingPressureUlcerContentSchema>;

const ymd = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);

/** POST /care-plan/nursing/pressure-ulcer-plans */
export const createNursingPressureUlcerPlanSchema = z.object({
  clientId: z.string().uuid(),
  facilityId: z.string().uuid(),
  plannedOn: ymd,
  onsetOn: ymd.nullable().optional(),
  authorStaffId: z.string().uuid().nullable().optional(),
  content: nursingPressureUlcerContentSchema,
});
/** PATCH /care-plan/nursing/pressure-ulcer-plans/:id（下書きだけ。全体と版を送る） */
export const updateNursingPressureUlcerPlanSchema = createNursingPressureUlcerPlanSchema
  .omit({ clientId: true, facilityId: true })
  .extend({ expectedUpdatedAt: z.iso.datetime({ offset: true }) });
/** 確定する・確定を取り消す・削除（版だけ） */
export const nursingPressureUlcerTransitionSchema = z.object({ expectedUpdatedAt: z.iso.datetime({ offset: true }) }).strict();
export const listNursingPressureUlcerPlansSchema = z.object({ clientId: z.string().uuid() });
/** GET /care-plan/nursing/pressure-ulcer-plans/draft（初期値。保存しない） */
export const draftNursingPressureUlcerPlanSchema = z.object({ clientId: z.string().uuid(), facilityId: z.string().uuid() });
/** 宛先（主治医・ケアマネ・利用者・控え） */
export const nursingPressureUlcerPrintQuerySchema = z.object({ to: z.enum(["doctor", "care_manager", "client", "office"]).default("client") });

export type CreateNursingPressureUlcerPlan = z.infer<typeof createNursingPressureUlcerPlanSchema>;
export type UpdateNursingPressureUlcerPlan = z.infer<typeof updateNursingPressureUlcerPlanSchema>;
export type NursingPressureUlcerPrintTo = z.infer<typeof nursingPressureUlcerPrintQuerySchema>["to"];

export type NursingPressureUlcerPlan = {
  id: string;
  organizationId: string;
  facilityId: string;
  clientId: string;
  plannedOn: string;
  onsetOn: string | null;
  authorStaffId: string | null;
  content: NursingPressureUlcerContent;
  status: "draft" | "active";
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** 一覧・詳細で出す（保存しない）。DESIGN-R の合計点（深さを除く） */
  designRTotal: number | null;
};

/** 初期値（`draftNursingPressureUlcerPlan`）。`sources` は初期値の出どころ（画面で「指示書から写しました」と出す） */
export type NursingPressureUlcerDraft = {
  clientId: string;
  facilityId: string;
  plannedOn: string;
  authorStaffId: string | null;
  content: NursingPressureUlcerContent;
  sources: { previous: string | null; instruction: boolean };
  /** 読めなかった出どころ（read の権限が無い） */
  unavailable: string[];
};

/** DESIGN-R 2020 の合計点（深さを除く・3C と 3 は 3 点）。どれも選んでいなければ null */
export function pressureUlcerDesignRTotal(designR: NursingPressureUlcerContent["designR"]): number | null {
  const scored = pressureUlcerDesignRItems.filter((k) => k !== "depth").map((k) => designR[k]).filter((v): v is NonNullable<typeof v> => v !== null);
  if (!scored.length) return null;
  return scored.reduce((sum, v) => sum + (v === "3C" ? 3 : Number(v)), 0);
}

/** 「できない」か「あり」が 1 つでもあれば看護計画を立てる（様式の「対処」） */
export function pressureUlcerNeedsCarePlan(risk: NursingPressureUlcerContent["risk"]): boolean {
  return pressureUlcerAbilityRisks.some((k) => risk[k] === "cannot") || pressureUlcerPresenceRisks.some((k) => risk[k] === "present");
}

/** 看護計画の欄が全部空か */
export function pressureUlcerCareEmpty(care: NursingPressureUlcerContent["care"]): boolean {
  return pressureUlcerCareKeys.every((k) => !care[k].trim());
}

export function normalizePressureUlcerContent(content: NursingPressureUlcerContent): NursingPressureUlcerContent {
  if (content.current.has !== "present") {
    return { ...content, designR: { depth: null, exudate: null, size: null, inflammation: null, granulation: null, necrosis: null, pocket: null } };
  }
  return content;
}
