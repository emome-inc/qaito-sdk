import { z } from "zod";

export const UPLOAD_PURPOSES = ["kaipoke_records", "intake_xlsx", "app_logo", "app_wide_logo", "portal_link_image", "library_asset", "direct_debit_result", "kokuhoren_notice", "iryo_return", "kyotaku_plan_origin", "clinical_record_source", "face_photo", "own_face_photo", "announcement_thumbnail", "recreation_document", "recreation_image", "careplan_link_csv", "feedback_screenshot", "addition_filing_evidence", "establishment_filing_evidence", "client_face_photo"] as const;
export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];

export const uploadPurposeSchema = z.enum(UPLOAD_PURPOSES);

/**
 * 顔写真（メンバーのアイコンを兼ね、顔認証デバイスの照合の元の写真でもある）の MIME と上限。
 * 画面は丸く切り抜いた 512px の画像を送る。検査は access-control の core が実体に対して行う（3 点セット）
 */
export const FACE_PHOTO_MIME: readonly string[] = ["image/jpeg", "image/png", "image/webp"];
export const FACE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/**
 * 用途の発行に要る権限。多くはモジュールの scope（文字列）だが、scope を持たない基盤の面
 * （アプリ設定＝管理コンソール）で使う用途はサインイン柱を要求する。
 * 本人が自分の分だけを変える用途（本人の顔写真）は「人としてログインしていること」だけを要求する
 * （`{ authenticated: "user" }`）。どの人のものを変えるかは、消費する本処理のゲートが本人に固定する。
 */
export type UploadPurposeRequirement = string | { readonly pillar: "console" } | { readonly authenticated: "user" };

/**
 * 用途の宣言（その実体を消費するモジュールが `{slug}/upload-purposes.ts` に書く）。
 * - `mime` … ③ commit で実体の Content-Type と突合する allowlist
 * - `maxBytes` … サイズ上限（bytes）
 * - `requires` … ① issue の発行に要る権限。**その実体を消費する本処理と同じ権限**にする
 *   （issue だけ緩いと「置けるが使えない staging を他人が量産できる」）
 */
export type UploadPurposeDeclaration = {
  readonly name: UploadPurpose;
  readonly mime: readonly string[];
  readonly maxBytes: number;
  readonly requires: UploadPurposeRequirement;
};

export const checksumSha256Schema = z.string().regex(/^[A-Za-z0-9+/]{43}=$/);

export const UPLOAD_PRESIGN_EXPIRES_SEC = 300;

export const uploadIssueRequestSchema = z.object({
  purpose: uploadPurposeSchema,
  /** 宣言 MIME。実体との一致は ③ commit で検証する */
  content_type: z.string().min(1).max(255),
  /** 宣言サイズ。実サイズとの一致は ③ commit（headObject）で検証する */
  size_bytes: z.number().int().positive(),
  /** 表示・監査用のファイル名。s3_key には使わない（パス注入を構造的に不可能にするため） */
  file_name: z.string().min(1).max(255).optional(),
});
export type UploadIssueRequest = z.infer<typeof uploadIssueRequestSchema>;

export const uploadIssueResponseSchema = z.object({
  /** staging の識別子（サーバ生成 UUID）。以降の API はこれだけを受け取る */
  staged_id: z.string().uuid(),
  upload_url: z.string().min(1),
  /** PUT 時に必ず付ける Content-Type（署名に含まれるため一致必須） */
  content_type: z.string().min(1),
  /** upload_url の有効期限（ISO8601） */
  expires_at: z.string(),
});
export type UploadIssueResponse = z.infer<typeof uploadIssueResponseSchema>;

/**
 * staged_id 経由でアップロード済みの実体を指すリクエスト。
 * かいぽけ parse / commit のように「multipart で受けていた本処理」がこれに置き換わる。
 */
export const stagedUploadRefSchema = z.object({
  staged_id: z.string().uuid(),
  /**
   * 表示・監査用のファイル名（import_jobs.meta 等に記録する）。
   * s3_key には使わない。省略時は各モジュールの既定名。
   */
  file_name: z.string().max(255).optional(),
});
export type StagedUploadRef = z.infer<typeof stagedUploadRefSchema>;
