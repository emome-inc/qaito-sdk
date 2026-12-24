import { z } from "zod";
import { ONCALL_VISIT_KINDS, ONCALL_VISIT_SERVICE_TYPE_CODES } from "./nursing-progress-notes";
import { isValidVisitKind, visitServiceCategoryValues } from "./schedule-visits";

const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/);

/** 訪問看護の担当の職種（予定外の訪問の主担当に付ける資格。省略は訪問区分から決める） */
export const NURSING_UNPLANNED_VISIT_QUALIFICATIONS = ["nurse", "associate_nurse", "pt", "ot", "st"] as const;
export type NursingUnplannedVisitQualification = (typeof NURSING_UNPLANNED_VISIT_QUALIFICATIONS)[number];

/**
 * 予定外の訪問を記録書Ⅱから作る（`POST /nursing/unplanned-visits`）。
 *
 * 保険の区分（`serviceCategory`）・サービス種類（`serviceTypeCode`）・訪問区分（`visitKind`）は**任意**。省略した分は、
 * その利用者の直近の訪問看護の訪問（同じ事業所）から写す。見つからなければ `SERVICE_TYPE_REQUIRED`（黙って 13 にしない）。
 * 主担当（`primaryStaffId`）の省略は、呼んだ人の職員。
 */
export const createNursingUnplannedVisitSchema = z
  .object({
    clientId: z.string().uuid(),
    facilityId: z.string().uuid(),
    /** 訪問日（YYYY-MM-DD） */
    serviceDate: z.string().date(),
    /** 訪問の開始時刻（HH:MM） */
    startTime: timeString,
    endTime: timeString.optional().nullable(),
    /** 主担当の職員。省略 = 呼んだ人の職員 */
    primaryStaffId: z.string().uuid().optional(),
    /** 保険の区分（schedule の訪問と同じ値域） */
    serviceCategory: z.enum(visitServiceCategoryValues).optional(),
    /** 13=訪問看護 / 63=介護予防訪問看護 */
    serviceTypeCode: z.enum(ONCALL_VISIT_SERVICE_TYPE_CODES).optional(),
    /** nurse=看護師等 / pt_ot_st=PT・OT・ST */
    visitKind: z.enum(ONCALL_VISIT_KINDS).optional(),
    /** 主担当に付ける職種。省略は訪問区分から（nurse → nurse・pt_ot_st → pt）。職員台帳の資格と合わなければ断られる */
    qualification: z.enum(NURSING_UNPLANNED_VISIT_QUALIFICATIONS).optional(),
    /** 前後の訪問との間隔が短い（利用者・担当）ことを確かめたうえで続ける */
    acknowledgeNearby: z.boolean().optional(),
    /** 主担当の勤務予定の外であることを確かめたうえで続ける */
    acknowledgeShift: z.boolean().optional(),
  })
  .refine((v) => v.serviceTypeCode === undefined || v.visitKind === undefined || isValidVisitKind(v.serviceTypeCode, v.visitKind), {
    path: ["visitKind"],
    message: "visitKind はサービス種類に合う値にしてください",
  });
export type CreateNursingUnplannedVisitInput = z.input<typeof createNursingUnplannedVisitSchema>;

/** 予定外の訪問の結果（成功） */
export type NursingUnplannedVisitData = { visitId: string; recordId: string };

/** 記録書Ⅱの付いた訪問を消す・付け替えるときの記録書Ⅱの扱い */
export const NURSING_VISIT_REMOVAL_RECORD_ACTIONS = ["delete", "move"] as const;
export type NursingVisitRemovalRecordAction = (typeof NURSING_VISIT_REMOVAL_RECORD_ACTIONS)[number];

/**
 * 訪問の削除（`POST /nursing/visits/:visitId/remove`）。記録書Ⅱが無い訪問は入力なしで削除する。
 * 有効な記録書Ⅱがあるときは `recordAction` が要る（delete = 下書きなら消す / move = `targetVisitId` の訪問へ付け替える）。
 */
export const removeNursingVisitSchema = z
  .object({
    recordAction: z.enum(NURSING_VISIT_REMOVAL_RECORD_ACTIONS).optional(),
    /** move のときの付け替え先の訪問（`removalOptions.moveTargets` の訪問） */
    targetVisitId: z.string().uuid().optional(),
  })
  .refine((v) => v.recordAction !== "move" || v.targetVisitId !== undefined, {
    path: ["targetVisitId"],
    message: "付け替え先の訪問を指定してください",
  });
export type RemoveNursingVisitInput = z.input<typeof removeNursingVisitSchema>;

/** `visit_has_nursing_record`（記録書Ⅱがあるので `recordAction` が要る）/ `record_finalized`（提出済みの記録書Ⅱは消せない）の識別子 */
export const NURSING_VISIT_REMOVAL_REASONS = {
  hasRecord: "visit_has_nursing_record",
  recordFinalized: "record_finalized",
  invalidTarget: "invalid_target_visit",
} as const;

/** 付け替え先の候補 1 件（同じ利用者・同じ日・取り消しでも削除でもなく・有効な記録書Ⅱの無い、自分以外の訪問） */
export type NursingVisitMoveTarget = {
  visitId: string;
  plannedStartTime: string;
  plannedEndTime: string | null;
  status: string;
};

/** 訪問の削除の前に画面が読む情報（`GET /nursing/visits/:visitId/removal-options`） */
export type NursingVisitRemovalOptions = {
  visitId: string;
  clientId: string;
  serviceDate: string;
  /** 有効な記録書Ⅱ。無ければ null */
  record: { id: string; status: "draft" | "final" } | null;
  moveTargets: NursingVisitMoveTarget[];
};

/** 訪問カレンダーの出力（path の利用者と query の事業所・月）。 */
export const nursingVisitCalendarQuerySchema = z.object({
  clientId: z.uuid(),
  facilityId: z.uuid(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});

export const nursingVisitRemovalOptionsSchema = z.object({ visitId: z.uuid() });

export const reassignNursingRecordSchema = z.object({
  recordId: z.string().uuid(),
  targetVisitId: z.string().uuid(),
}).strict();
export type ReassignNursingRecordInput = z.input<typeof reassignNursingRecordSchema>;
