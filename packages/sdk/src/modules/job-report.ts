
import type {
  FarmCropKey,
  JobFarmFacility,
  JobFarmMine,
  JobReport,
  JobReportMyToday,
  JobReportPhotoTicket,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

/**
 * マイジョブ報告 — 出勤時・退勤時の報告。自分の報告（`me`）は scope なし（人のサインインの資格だけ）。
 * ほかの人の報告（`reports`）は見るだけ（`job-report:read`）。casing = camelCase。
 */
export function createJobReportNamespace(tx: SdkTransport) {
  return {
    /** 画面の出し分けの材料（ほかの人の報告を見られるか）GET /job-report/permission-context */
    permissionContext: () =>
      tx.request<{ userId: string | null; canRead: boolean }>("GET", "/job-report/permission-context"),
    /** 自分の報告（今日・下書き・出勤と退勤を出す・自分の履歴・消す）。scope なし */
    me: {
      /** 自分の今日の状態と報告 GET /job-report/me/today */
      today: () => tx.request<JobReportMyToday>("GET", "/job-report/me/today"),
      /** 出勤時の下書き（今日の予定から・出勤は今日だけ）GET /job-report/me/start-draft */
      startDraft: () =>
        tx.request<import("@qaito/schemas/job-report").JobReportStartDraft>("GET", "/job-report/me/start-draft"),
      /** 退勤時の下書き（今日の予定と業務実績から）GET /job-report/me/end-draft */
      endDraft: (params?: { workDate?: string }) =>
        tx.request<import("@qaito/schemas/job-report").JobReportEndDraft>("GET", `/job-report/me/end-draft${buildQueryString(params)}`),
      /** 自分の業務実績（アプリ › モジュール › 何件・workDate で過去の日・省くと今日の状態と同じ日）GET /job-report/me/activity */
      activity: (params?: { workDate?: string }) =>
        tx.request<import("@qaito/schemas/job-report").JobReportMyActivity>("GET", `/job-report/me/activity${buildQueryString(params)}`),
      /** 自分の期間の日ごとの業務実績（62 日まで・今日まで）GET /job-report/me/activity/trend */
      activityTrend: (params: { from: string; to: string }) =>
        tx.request<import("@qaito/schemas/job-report").JobReportMyActivityTrend>("GET", `/job-report/me/activity/trend${buildQueryString(params)}`),
      /** 出勤を報告する POST /job-report/me/start */
      submitStart: (input: import("@qaito/schemas/job-report").SubmitJobReportStartInput) =>
        tx.request<JobReport>("POST", "/job-report/me/start", input),
      /** 退勤を報告する（出勤の出し忘れは start に）POST /job-report/me/end */
      submitEnd: (input: import("@qaito/schemas/job-report").SubmitJobReportEndInput) =>
        tx.request<JobReport>("POST", "/job-report/me/end", input),
      /** 自分の履歴（日付・期間で絞る）GET /job-report/me/reports */
      listReports: (params?: Partial<Omit<import("@qaito/schemas/job-report").ListJobReportsQuery, "userId" | "facilityId">>) =>
        tx.request<{ rows: JobReport[]; total: number }>("GET", `/job-report/me/reports${buildQueryString(params)}`),
      /** 自分の 1 件 GET /job-report/me/reports/:id */
      getReport: (id: string) =>
        tx.request<JobReport>("GET", `/job-report/me/reports/${pathParam(id, "id")}`),
      /** 自分の報告を消す（論理削除）DELETE /job-report/me/reports/:id */
      deleteReport: (id: string) =>
        tx.request<{ id: string }>("DELETE", `/job-report/me/reports/${pathParam(id, "id")}`),
    },
    /** 農園（自分の区画と、事業所の農園の姿）。scope なし */
    farm: {
      /** 自分の農園の区画と、今受け取れるポイントを返します GET /job-report/me/farm */
      mine: () => tx.request<JobFarmMine>("GET", "/job-report/me/farm"),
      /** 行動記録と出勤・退勤の報告のポイントを、自分の農園に受け取ります POST /job-report/me/farm/collect */
      collect: () => tx.request<JobFarmMine>("POST", "/job-report/me/farm/collect"),
      /** 自分の農園の空いたマスに、ポイントで種をまきます POST /job-report/me/farm/plant */
      plant: (input: { tile: number; crop: import("@qaito/schemas/job-report").FarmCropKey }) =>
        tx.request<JobFarmMine>("POST", "/job-report/me/farm/plant", input),
      /** 自分の農園の作物に水をやります（1 回 1 ポイント）。tile だけならそのマスに 1 回、times で続けて、max でやれるだけ（tile を省くと育っているマス全部に）。実るまで・ポイントが尽きるまでで止まります POST /job-report/me/farm/water */
      water: (input: { tile?: number; times?: number; max?: boolean }) =>
        tx.request<JobFarmMine>("POST", "/job-report/me/farm/water", input),
      /** 自分の農園の実った作物を収穫します POST /job-report/me/farm/harvest */
      harvest: (input: { tile: number }) =>
        tx.request<JobFarmMine>("POST", "/job-report/me/farm/harvest", input),
      /** 自分の事業所の人の農園（名前・レベル・作物の姿）を返します GET /job-report/farm */
      facility: () => tx.request<JobFarmFacility>("GET", "/job-report/farm"),
    },
    /** ほかの人の報告の一覧・1 件・業務記録（job-report:read） */
    reports: {
      /** 一覧（日付・期間・事業所・人で絞る）GET /job-report/reports */
      list: (params?: Partial<import("@qaito/schemas/job-report").ListJobReportsQuery>) =>
        tx.request<{ rows: JobReport[]; total: number }>("GET", `/job-report/reports${buildQueryString(params)}`),
      /** GET /job-report/reports/:id */
      get: (id: string) => tx.request<JobReport>("GET", `/job-report/reports/${pathParam(id, "id")}`),
      /** 報告 1 つの業務記録（その報告の人の、その日の件数・job-report:read）GET /job-report/reports/:id/activity */
      activity: (id: string) =>
        tx.request<import("@qaito/schemas/job-report").JobReportMyActivity>("GET", `/job-report/reports/${pathParam(id, "id")}/activity`),
    },
    /** 報告した人の顔写真（1 枚の署名 URL・job-report:read） */
    people: {
      /** 報告した人の顔写真の署名 URL（60 秒・報告のある人だけ・job-report:read）GET /job-report/people/:userId/photo */
      photoUrl: (userId: string) =>
        tx.request<JobReportPhotoTicket>("GET", `/job-report/people/${pathParam(userId, "userId")}/photo`),
    },
  };
}
