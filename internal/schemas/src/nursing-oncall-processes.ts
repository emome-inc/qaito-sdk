import { z } from "zod";
import type { ProcessKey } from "./regulatory/__generated__/keys";

/** 固定マスタの工程（`tool.reg_processes`・記録の種類 `nursing_oncall`）のうち、記録から日を出せるもの */
export type NursingOncallProcessKey = Extract<ProcessKey, "oncall_contact" | "emergency_visit">;

export const listNursingOncallProcessesQuerySchema = z.object({
  facilityId: z.string().uuid(),
  /** 対象の月（YYYY-MM） */
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  clientId: z.string().uuid().optional(),
});
export type ListNursingOncallProcessesQuery = z.infer<typeof listNursingOncallProcessesQuerySchema>;

/**
 * 記録の抜け。
 * - `visit_not_linked` … 結果を緊急訪問にした記録に、生きている訪問が結ばれていない（id は経過記録）
 * - `visit_record_missing` … 緊急の訪問の記録書Ⅱが要対応のまま（id は訪問。決まりは状況一覧と同じ）
 */
export type NursingOncallGap = { kind: "visit_not_linked" | "visit_record_missing"; date: string; id: string };

export type NursingOncallClientProcesses = {
  clientId: string;
  /** 工程ごとの、記録のある日（重なりなし・古い順）。名前と並びは固定マスタのまま */
  processes: { key: NursingOncallProcessKey; name: string; shortName: string | null; dates: string[] }[];
  gaps: NursingOncallGap[];
};

export type NursingOncallProcesses = {
  month: string;
  /** 訪問を読む権限（schedule:read）があるか。false なら緊急の訪問の日と記録書Ⅱの抜けは出さない */
  visitsVisible: boolean;
  /** 電話の対応か緊急の訪問があった利用者だけ */
  clients: NursingOncallClientProcesses[];
};
