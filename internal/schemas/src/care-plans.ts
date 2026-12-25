
import {
  careplanCertificationStateValues,
  careplanCreationKindValues,
  careplanLifeSupportReasonCodeValues,
  careplanScheduleFrequencyValues,
  type CareplanCertificationState,
  type CareplanCreationKind,
  type CareplanLifeSupportReasonCode,
  type CareplanScheduleFrequency,
} from "./api/careplan";

export const carePlanStatuses = [
  "draft",
  "review",
  "approved",
  "active",
  "expired",
  "revised",
] as const;

export type CarePlanStatus = (typeof carePlanStatuses)[number];

export const CONFIRMED_CARE_PLAN_STATUSES: readonly string[] = ["approved", "active"] satisfies CarePlanStatus[];

export function isConfirmedCarePlanStatus(status: string): boolean {
  return CONFIRMED_CARE_PLAN_STATUSES.includes(status);
}

export const statusLabels: Record<CarePlanStatus, string> = {
  draft: "下書き",
  review: "確認中",
  approved: "承認済",
  active: "実施中",
  expired: "期限切れ",
  revised: "改定済",
};

/** DB の CHECK が許す古い値（0076 の前からの行）。選択肢には出さず、表示だけ名前を引く */
const LEGACY_STATUS_LABELS: Readonly<Record<string, string>> = {
  in_review: "確認中",
  withdrawn: "取り下げ",
};

/** 状態の表示名。知らない値は内部の値を出さず「—」にする */
export function carePlanStatusLabel(status: string | null | undefined): string {
  if (!status) return "—";
  return statusLabels[status as CarePlanStatus] ?? LEGACY_STATUS_LABELS[status] ?? "—";
}

export const statusOptions = carePlanStatuses.map((s) => ({
  value: s,
  label: statusLabels[s],
}));

export const carePlanSources = ["internal", "external"] as const;

export type CarePlanSource = (typeof carePlanSources)[number];

export const sourceLabels: Record<CarePlanSource, string> = {
  internal: "自社作成",
  external: "外部取込",
};

export const sourceOptions = carePlanSources.map((s) => ({
  value: s,
  label: sourceLabels[s],
}));

/** 作成区分（第1表の「初回・紹介・継続」） */
export const careplanCreationKindLabels: Readonly<Record<CareplanCreationKind, string>> = {
  first: "初回",
  referral: "紹介",
  continuing: "継続",
};
export const careplanCreationKindOptions = careplanCreationKindValues.map((v) => ({ value: v, label: careplanCreationKindLabels[v] }));

/** 認定の状態（第1表の「認定済・申請中」） */
export const careplanCertificationStateLabels: Readonly<Record<CareplanCertificationState, string>> = {
  certified: "認定済",
  applying: "申請中",
};
export const careplanCertificationStateOptions = careplanCertificationStateValues.map((v) => ({
  value: v,
  label: careplanCertificationStateLabels[v],
}));

/** 生活援助中心型の算定理由（第1表の 1〜3） */
export const careplanLifeSupportReasonCodeLabels: Readonly<Record<CareplanLifeSupportReasonCode, string>> = {
  living_alone: "一人暮らし",
  family_disability: "家族等が障害、疾病等",
  other: "その他",
};
export const careplanLifeSupportReasonCodeOptions = careplanLifeSupportReasonCodeValues.map((v) => ({
  value: v,
  label: careplanLifeSupportReasonCodeLabels[v],
}));

export const careplanScheduleFrequencyLabels: Readonly<Record<CareplanScheduleFrequency, string>> = {
  weekly: "毎週",
  biweekly_a: "隔週（第 1 週から）",
  biweekly_b: "隔週（第 2 週から）",
  monthly: "月 1 回",
};
export const careplanScheduleFrequencyOptions = careplanScheduleFrequencyValues.map((v) => ({
  value: v,
  label: careplanScheduleFrequencyLabels[v],
}));

export const daysOfWeek = [
  { value: "mon", label: "月" },
  { value: "tue", label: "火" },
  { value: "wed", label: "水" },
  { value: "thu", label: "木" },
  { value: "fri", label: "金" },
  { value: "sat", label: "土" },
  { value: "sun", label: "日" },
] as const;

export const KYOTAKU_OFFICE_UNRESOLVED = ["kyotakuOfficeNone", "kyotakuOfficeNotAssigned", "kyotakuOfficeAmbiguous"] as const;
export type KyotakuOfficeUnresolved = (typeof KYOTAKU_OFFICE_UNRESOLVED)[number];
export const isKyotakuOfficeUnresolved = (d: unknown): d is KyotakuOfficeUnresolved =>
  typeof d === "string" && (KYOTAKU_OFFICE_UNRESOLVED as readonly string[]).includes(d);
