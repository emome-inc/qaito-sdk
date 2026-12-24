import { z } from "zod";

/**
 * 利用者のドライブのファイルを読み取り、人が確かめた項目だけを反映する。
 * 読み取り（`POST /nursing/clients/:id/file-readings`）は候補を返すだけで、台帳は変えない。
 * 反映（`POST /nursing/clients/:id/file-readings/apply`）は選んだ項目だけを保存する。
 */
export const NURSING_FILE_READ_MAX = 5;

export const readNursingClientFilesSchema = z.object({
  documentIds: z.array(z.string().uuid()).min(1).max(NURSING_FILE_READ_MAX),
  /** 前に読み取った結果を使わず、読み直す */
  reread: z.boolean().optional(),
});
export type ReadNursingClientFilesInput = z.input<typeof readNursingClientFilesSchema>;

export type NursingReadFileKind = "nursing_instruction" | "special_instruction" | "insurance_card";
export type NursingReadFile = {
  documentId: string;
  fileName: string;
  /** 種類が分からない・まだ対応していない書類は null */
  kind: NursingReadFileKind | null;
  /**
   * ok / unsupported_type = 画像・PDF ではない / unknown_document = 指示書・保険証ではない /
   * failed = 読み取れなかった / forbidden = 反映先の書き込み権限が無い
   */
  status: "ok" | "unsupported_type" | "unknown_document" | "failed" | "forbidden";
  /** 書類の氏名（または生年月日）が、この利用者と食い違う */
  otherPerson: boolean;
  /** 反映すると新しい指示書ができる。false = 登録済みの内容を直す（保険証・種類と開始日が同じ指示書） */
  createsNew: boolean;
};

export type NursingFileCandidate = {
  /** 反映するときに送り返す名前（`{documentId}:{項目}`） */
  id: string;
  documentId: string;
  target: "instruction" | "insurance";
  /** 項目の名前（画面に出す日本語） */
  label: string;
  /** 登録済みの値（表示用。無ければ null）。指示書は毎回新しく作るので、種類と開始日が同じ指示書があるときだけ入る */
  current: string | null;
  /** 読み取った値（表示用） */
  value: string;
  /** 直すときの入力の形 */
  input: "text" | "textarea" | "date" | "select";
  options?: { value: string; label: string }[];
  /** 保存に使う生の値（日付は YYYY-MM-DD・選択は options の value） */
  raw: string;
  /** 薬の表・機器の一覧のように、1 つの入力欄では直せない項目。反映するかどうかだけを選ぶ（直すのは指示書の画面） */
  fixed?: boolean;
  /** ○で選ぶ欄・読み取りに自信が無い欄。画面で「要確認」を付け、はじめは選ばない */
  needsReview: boolean;
  /** 今の値と同じ（反映しても変わらない） */
  same: boolean;
};

export type NursingFileReading = {
  files: NursingReadFile[];
  candidates: NursingFileCandidate[];
  /** 反映のときに送り返す。読み取りのあとに台帳が変わっていたら反映を止めるための印 */
  revision: string;
};

export const applyNursingFileReadingSchema = z.object({
  revision: z.string().min(1).max(200),
  documentIds: z.array(z.string().uuid()).min(1).max(NURSING_FILE_READ_MAX),
  items: z.array(z.object({ id: z.string().min(1).max(200), raw: z.string().max(4000) })).min(1).max(100),
});
export type ApplyNursingFileReadingInput = z.input<typeof applyNursingFileReadingSchema>;
export type NursingFileApplied = { applied: number };
