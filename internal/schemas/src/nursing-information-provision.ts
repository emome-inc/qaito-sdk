import { z } from "zod";
export const nursingInformationRecipientKinds = ["municipality", "consultation_support", "school", "hospital", "geriatric_health_facility", "integrated_care_hospital"] as const;
export const nursingInformationRecipientLabels: Record<typeof nursingInformationRecipientKinds[number], string> = { municipality: "市町村・都道府県", consultation_support: "相談支援事業者", school: "学校・保育所等", hospital: "保険医療機関", geriatric_health_facility: "介護老人保健施設", integrated_care_hospital: "介護医療院" };
const text = (max: number) => z.string().max(max).optional();
export const nursingInformationContentSchema = z.object({
  formRevision: z.literal("r8").default("r8"), clientName: text(10000), sex: text(10000), birthDate: text(10000), age: z.number().int().min(0).max(150).optional(), occupation: text(10000), address: text(10000), phone: text(10000),
  doctorName: text(10000), doctorAddress: text(10000), mainDiagnosis: text(10000), facilityName: text(10000), facilityAddress: text(10000), facilityPhone: text(10000), facilityManagerName: text(10000),
  adl: z.object({ mobility: z.enum(["", "自立", "一部介助", "全面介助"]).optional(), excretion: z.enum(["", "自立", "一部介助", "全面介助"]).optional(), dressing: z.enum(["", "自立", "一部介助", "全面介助"]).optional(), eating: z.enum(["", "自立", "一部介助", "全面介助"]).optional(), bathing: z.enum(["", "自立", "一部介助", "全面介助"]).optional(), grooming: z.enum(["", "自立", "一部介助", "全面介助"]).optional() }).strict().optional(),
  careLevel: text(10000), condition: text(10000), visitDays: z.number().int().min(0).max(31).optional(), visitCount: z.number().int().min(0).max(1000).optional(),
  family: text(10000), nursingContent: text(10000), neededServices: text(10000), specialNotes: text(10000), dailyLife: z.object({ life: text(10000), medication: text(10000), work: text(10000), family: text(10000) }).strict().optional(),
  diseaseCourse: text(10000), medicalCare: text(10000), pastHistory: text(10000), otherServices: text(10000), nursingProblems: text(10000), careMethods: text(10000), other: text(10000),
}).strict();
export type NursingInformationContent = z.infer<typeof nursingInformationContentSchema>;
const base = z.object({
  clientId: z.string().uuid(), facilityId: z.string().uuid(), recipientKind: z.enum(nursingInformationRecipientKinds), formNo: z.number().int().min(1).max(4),
  recipientName: z.string().trim().min(1,"提供先名称を入力してください").max(200), recipientPerson: text(100), requestedBy: text(100), requestedOn: z.iso.date().nullable().optional(), medicalInstitutionId: z.string().uuid().nullable().optional(),
  providedOn: z.iso.date().nullable().optional(), consentOn: z.iso.date().nullable().optional(), provisionReason: z.enum(["enrollment", "transfer", "care_change"]).nullable().optional(), content: nursingInformationContentSchema,
  authorStaffId: z.string().uuid().nullable().optional(),
}).strict();
export function informationProvisionCombination(v: { recipientKind: string; formNo: number; provisionReason?: string | null; content?: NursingInformationContent; recipientName?: string; recipientPerson?: string | null; providedOn?: string | null }, ctx: z.RefinementCtx) {
  const allowed = v.recipientKind === "school" ? [3] : ["municipality", "consultation_support"].includes(v.recipientKind) ? [1, 2] : [4];
  if (!allowed.includes(v.formNo)) ctx.addIssue({ code: "custom", path: ["formNo"], message: "提供先の区分と様式が一致しません" });
  if (v.content) validateInformationPaper(v as InformationPaperInput, ctx);
  if (v.provisionReason && v.recipientKind !== "school") ctx.addIssue({ code: "custom", path: ["provisionReason"], message: "追加の提供事由は学校等のみです" });
}
export const createNursingInformationProvisionSchema = base.superRefine(informationProvisionCombination);
export const updateNursingInformationProvisionSchema = base.omit({ clientId: true, facilityId: true }).extend({ expectedUpdatedAt: z.iso.datetime({ offset: true }) }).superRefine(informationProvisionCombination);
export const nursingInformationTransitionSchema = z.object({ expectedUpdatedAt: z.iso.datetime({ offset: true }) }).strict();
export const listNursingInformationProvisionsSchema = z.object({ clientId: z.string().uuid().optional(), facilityId: z.string().uuid().optional(), month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional() }).refine(v => !!v.clientId || !!v.facilityId, { message: "利用者か事業所を指定してください" });
export const draftNursingInformationProvisionSchema = z.object({ clientId: z.string().uuid(), facilityId: z.string().uuid(), month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), recipientKind: z.enum(nursingInformationRecipientKinds).default("municipality") });
export type CreateNursingInformationProvision = z.infer<typeof createNursingInformationProvisionSchema>;
export type UpdateNursingInformationProvision = z.infer<typeof updateNursingInformationProvisionSchema>;
export type NursingInformationProvision = Omit<CreateNursingInformationProvision, "recipientPerson" | "requestedBy" | "requestedOn" | "medicalInstitutionId" | "providedOn" | "consentOn" | "provisionReason" | "authorStaffId"> & {
 recipientPerson: string | null; requestedBy: string | null; requestedOn: string | null; medicalInstitutionId: string | null; providedOn: string | null; consentOn: string | null; provisionReason: "enrollment" | "transfer" | "care_change" | null; authorStaffId: string | null; id: string; status: "draft" | "provided"; organizationId: string; providedAt: string | null; createdAt: string; updatedAt: string; warnings?: NursingInformationWarnings; unavailable?: string[]; lastVisitDate?: string | null };
export type NursingInformationWarnings = { duplicateMonthlyProvision: boolean; overTwoWeeks: boolean };

/** 原本の欄幅と行高から保守的に算出した収まり。全角1・英数字0.75（幅の広い字は1）で数える。描画検査も同じ欄を測る。 */
export const NURSING_INFORMATION_FORM_LIMITS = {
  "1": {
    "clientName": {
      "units": 49,
      "lines": 1
    },
    "identity": {
      "units": 56,
      "lines": 1
    },
    "address": {
      "units": 49,
      "lines": 2
    },
    "phone": {
      "units": 49,
      "lines": 1
    },
    "doctorName": {
      "units": 49,
      "lines": 1
    },
    "doctorAddress": {
      "units": 49,
      "lines": 2
    },
    "mainDiagnosis": {
      "units": 49,
      "lines": 1
    },
    "providedOn": {
      "units": 8,
      "lines": 1
    },
    "recipient": {
      "units": 40,
      "lines": 2
    },
    "facility": {
      "units": 28,
      "lines": 5
    },
    "adl": {
      "units": 56,
      "lines": 3
    },
    "careLevel": {
      "units": 56,
      "lines": 1
    },
    "condition": {
      "units": 49,
      "lines": 2
    },
    "visits": {
      "units": 9,
      "lines": 1
    },
    "family": {
      "units": 49,
      "lines": 3
    },
    "nursingContent": {
      "units": 49,
      "lines": 5
    },
    "neededServices": {
      "units": 49,
      "lines": 7
    },
    "specialNotes": {
      "units": 49,
      "lines": 7
    }
  },
  "2": {
    "clientName": {
      "units": 49,
      "lines": 1
    },
    "identity": {
      "units": 56,
      "lines": 1
    },
    "address": {
      "units": 49,
      "lines": 2
    },
    "phone": {
      "units": 49,
      "lines": 1
    },
    "doctorName": {
      "units": 49,
      "lines": 1
    },
    "doctorAddress": {
      "units": 49,
      "lines": 2
    },
    "mainDiagnosis": {
      "units": 49,
      "lines": 1
    },
    "providedOn": {
      "units": 8,
      "lines": 1
    },
    "recipient": {
      "units": 40,
      "lines": 2
    },
    "facility": {
      "units": 28,
      "lines": 5
    },
    "dailyLife.life": {
      "units": 53,
      "lines": 1
    },
    "dailyLife.medication": {
      "units": 53,
      "lines": 1
    },
    "dailyLife.work": {
      "units": 53,
      "lines": 1
    },
    "careLevel": {
      "units": 56,
      "lines": 1
    },
    "visits": {
      "units": 5,
      "lines": 1
    },
    "family": {
      "units": 49,
      "lines": 3
    },
    "nursingContent": {
      "units": 49,
      "lines": 4
    },
    "neededServices": {
      "units": 49,
      "lines": 7
    },
    "specialNotes": {
      "units": 49,
      "lines": 7
    }
  },
  "3": {
    "clientName": {
      "units": 49,
      "lines": 1
    },
    "identity": {
      "units": 56,
      "lines": 1
    },
    "address": {
      "units": 49,
      "lines": 2
    },
    "phone": {
      "units": 49,
      "lines": 1
    },
    "doctorName": {
      "units": 49,
      "lines": 1
    },
    "doctorAddress": {
      "units": 49,
      "lines": 2
    },
    "mainDiagnosis": {
      "units": 49,
      "lines": 1
    },
    "providedOn": {
      "units": 8,
      "lines": 1
    },
    "recipient": {
      "units": 40,
      "lines": 2
    },
    "facility": {
      "units": 28,
      "lines": 5
    },
    "diseaseCourse": {
      "units": 49,
      "lines": 2
    },
    "dailyLife.life": {
      "units": 53,
      "lines": 1
    },
    "dailyLife.medication": {
      "units": 53,
      "lines": 1
    },
    "dailyLife.family": {
      "units": 53,
      "lines": 2
    },
    "visits": {
      "units": 5,
      "lines": 1
    },
    "nursingContent": {
      "units": 49,
      "lines": 8
    },
    "medicalCare": {
      "units": 49,
      "lines": 8
    },
    "specialNotes": {
      "units": 49,
      "lines": 7
    }
  },
  "4": {
    "clientName": {
      "units": 54,
      "lines": 1
    },
    "identity": {
      "units": 55,
      "lines": 1
    },
    "address": {
      "units": 49,
      "lines": 1
    },
    "phone": {
      "units": 54,
      "lines": 1
    },
    "doctorName": {
      "units": 54,
      "lines": 1
    },
    "doctorAddress": {
      "units": 49,
      "lines": 2
    },
    "mainDiagnosis": {
      "units": 54,
      "lines": 1
    },
    "providedOn": {
      "units": 11,
      "lines": 1
    },
    "recipient": {
      "units": 35,
      "lines": 3
    },
    "facility": {
      "units": 31,
      "lines": 5
    },
    "pastHistory": {
      "units": 49,
      "lines": 1
    },
    "careLevel": {
      "units": 49,
      "lines": 1
    },
    "otherServices": {
      "units": 54,
      "lines": 1
    },
    "dailyLife.life": {
      "units": 53,
      "lines": 1
    },
    "dailyLife.medication": {
      "units": 53,
      "lines": 2
    },
    "dailyLife.family": {
      "units": 53,
      "lines": 2
    },
    "nursingProblems": {
      "units": 53,
      "lines": 1
    },
    "nursingContent": {
      "units": 53,
      "lines": 4
    },
    "careMethods": {
      "units": 53,
      "lines": 10
    },
    "other": {
      "units": 53,
      "lines": 2
    },
    "destination": {
      "units": 35,
      "lines": 2
    }
  }
} as const;
export const NURSING_INFORMATION_COMMON_CONTENT = ["formRevision", "clientName", "sex", "birthDate", "age", "occupation", "address", "phone", "doctorName", "doctorAddress", "mainDiagnosis", "facilityName", "facilityAddress", "facilityPhone", "facilityManagerName"] as const;
const formContent: Record<number, readonly string[]> = {
  1: ["adl", "careLevel", "condition", "visitDays", "visitCount", "family", "nursingContent", "neededServices", "specialNotes"],
  2: ["dailyLife", "careLevel", "visitDays", "family", "nursingContent", "neededServices", "specialNotes"],
  3: ["diseaseCourse", "dailyLife", "visitDays", "nursingContent", "medicalCare", "specialNotes"],
  4: ["pastHistory", "careLevel", "otherServices", "dailyLife", "nursingProblems", "nursingContent", "careMethods", "other"],
};
export function nursingInformationContentForForm(formNo: number, content: NursingInformationContent): NursingInformationContent {
  const allowed = new Set<string>([...NURSING_INFORMATION_COMMON_CONTENT, ...(formContent[formNo] ?? [])]);
  if (formNo === 3) allowed.delete("occupation");
  const out = Object.fromEntries(Object.entries(content).filter(([k]) => allowed.has(k))) as NursingInformationContent;
  if (out.dailyLife) { const { life, medication, work, family } = out.dailyLife; out.dailyLife = formNo === 2 ? { life, medication, work } : { life, medication, family }; }
  return out;
}
export type InformationPaperInput = { formNo: number; recipientName?: string; recipientPerson?: string | null; providedOn?: string | null; content: NursingInformationContent };
export function nursingInformationPaperTextValues(d: InformationPaperInput): Record<string,string> {
  const c=d.content; const values: Record<string,string> = Object.fromEntries(Object.entries(c).filter(([,v])=>typeof v === "string").map(([k,v])=>[k,String(v)]));
  for (const [k,v] of Object.entries(c.dailyLife ?? {})) values[`dailyLife.${k}`]=v ?? "";
  values.identity=`性別 ${c.sex ?? ""}　生年月日 ${c.birthDate ?? ""}${c.age === undefined ? "" : `（${c.age}歳）`}　${d.formNo === 3 ? "" : `職業 ${c.occupation ?? ""}`}`;
  values.recipient=(d.formNo===4?[d.recipientPerson,d.recipientName]:[d.recipientName,d.recipientPerson]).filter(Boolean).join("　")+" 殿";
  values.destination=d.recipientName??"";
  values.facility=[c.facilityAddress,c.facilityName,c.facilityPhone && `電話番号 ${c.facilityPhone}`,c.facilityManagerName && `管理者氏名 ${c.facilityManagerName}`].filter(Boolean).join("\n");
  values.visits=`${c.visitDays ?? ""}日${d.formNo === 1 ? `（${c.visitCount ?? ""}回）` : ""}`;
  values.adl=Object.entries(c.adl ?? {}).filter(([,v])=>v).map(([k,v])=>`${({mobility:"移動",excretion:"排泄",dressing:"着替",eating:"食事",bathing:"入浴",grooming:"整容"} as Record<string,string>)[k]} ${v}`).join("　");
  values.providedOn=d.providedOn ?? ""; return values;
}
export function informationPaperLineCount(text: string, units: number): number {
  return text.split("\n").reduce((total,line)=>{ let rows=1, width=0; for(const char of line){ const next=/[ -~]/.test(char)&&!/[MW@#%]/.test(char)?0.75:1; if(width+next>units){rows++;width=0;} width+=next; } return total+rows; },0);
}
export function informationPaperOverflow(d: InformationPaperInput): string[] {
  const fields=NURSING_INFORMATION_FORM_LIMITS[String(d.formNo) as keyof typeof NURSING_INFORMATION_FORM_LIMITS]; if(!fields)return ["formNo"];
  const values=nursingInformationPaperTextValues(d); return Object.entries(fields).filter(([key,box])=>informationPaperLineCount(values[key]??"",box.units)>box.lines).map(([key])=>key);
}
function validateInformationPaper(d: InformationPaperInput, ctx: z.RefinementCtx) {
  for(const key of informationPaperOverflow(d)) ctx.addIssue({code:"custom",path:["content",...key.split(".")],message:"帳票の欄に収まりません。文章を短くするか改行を減らしてください"});
}

export const nursingInformationAiFields: Record<number, readonly string[]> = {
  1: ["condition", "family", "nursingContent", "neededServices", "specialNotes"],
  2: ["family", "nursingContent", "neededServices", "specialNotes"],
  3: ["diseaseCourse", "nursingContent", "medicalCare", "specialNotes"],
  4: ["pastHistory", "otherServices", "nursingProblems", "nursingContent", "careMethods", "other"],
};

export const nursingInformationMemoSchema = z.object({
  id: z.string().uuid().optional(),
  facilityId: z.string().uuid(),
  clientId: z.string().uuid(),
  formNo: z.number().int().min(1).max(4),
  memo: z.string().trim().min(1).max(4000),
  direction: z.string().trim().max(500).optional(),
}).strict();
export type NursingInformationMemo = z.infer<typeof nursingInformationMemoSchema>;
