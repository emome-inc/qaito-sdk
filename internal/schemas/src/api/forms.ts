import { z } from "zod";

/** GET /forms/templates クエリパラメータ（一覧の絞り込み） */
export const formTemplateListQueryApiSchema = z.object({
  ownerModule: z.string().max(32).optional(),
  serviceCategory: z.string().max(2).optional(),
  includeDeprecated: z.coerce.boolean().optional(),
});

/** form_templates.form_id パスパラメータ（varchar slug・UUID ではない） */
export const formTemplateIdParamApiSchema = z.object({
  formId: z.string().min(1).max(64),
});

/**
 * 出力履歴（form_outputs）記録用の内部スキーマ。
 * 所有モジュールの帳票出力ハンドラが、xlsx-form-filler / renderHtmlToPdf でのレスポンス生成直後に
 * この形で `tool.form_outputs` へ INSERT する（forms モジュール自身のエンドポイントではない）。
 */
export const recordFormOutputApiSchema = z.object({
  formId: z.string().min(1).max(64),
  clientId: z.string().uuid().optional(),
  facilityId: z.string().uuid().optional(),
  targetPeriod: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "targetPeriod は YYYY-MM 形式です")
    .optional(),
  targetDate: z.string().date().optional(),
});

/** GET /forms/outputs クエリパラメータ（出力履歴一覧・監査用） */
export const formOutputListQueryApiSchema = z.object({
  formId: z.string().max(64).optional(),
  clientId: z.string().uuid().optional(),
  facilityId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export type FormTemplateListQueryApi = z.infer<typeof formTemplateListQueryApiSchema>;
export type RecordFormOutputApi = z.infer<typeof recordFormOutputApiSchema>;
export type FormOutputListQueryApi = z.infer<typeof formOutputListQueryApiSchema>;

/** 封筒の大きさ（長形3号・長形4号・角形2号・角形3号・角形A4号） */
export const ENVELOPE_SIZES = ["naga3", "naga4", "kaku2", "kaku3", "kakuA4"] as const;
export type EnvelopeSize = (typeof ENVELOPE_SIZES)[number];

/** 敬称。sensei = 「先生 御侍史」（医師）・sama = 「様」・onchu = 「御中」・none = 付けない */
export const ENVELOPE_HONORIFICS = ["sensei", "sama", "onchu", "none"] as const;
export type EnvelopeHonorific = (typeof ENVELOPE_HONORIFICS)[number];

/** 刷る封筒。send = 送る封筒・return = 返信用封筒・both = 送る封筒と返信用封筒を続けて 2 枚 */
export const ENVELOPE_KINDS = ["send", "return", "both"] as const;
export type EnvelopeKind = (typeof ENVELOPE_KINDS)[number];

const envelopeText = (max: number) => z.string().trim().max(max).default("");

/** 1 回で作る封筒の宛先の上限（一括印刷と同じ 100 件） */
export const ENVELOPE_BATCH_MAX = 100;

/** 送る封筒の宛先 */
export const envelopeRecipientApiSchema = z.object({
  postalCode: envelopeText(10),
  address1: envelopeText(80),
  address2: envelopeText(80),
  organization: envelopeText(60),
  department: envelopeText(60),
  name: envelopeText(40),
  honorific: z.enum(ENVELOPE_HONORIFICS),
});

/** 送る封筒の下の差出人の欄（横書き） */
export const envelopeSenderApiSchema = z.object({
  name: z.string().trim().min(1).max(60),
  postalCode: envelopeText(10),
  address: envelopeText(120),
  phone: envelopeText(20),
  fax: envelopeText(20),
});

/** 返信用封筒の宛先（自分の事業所と担当者・「行」で終える） */
export const envelopeReturnToApiSchema = z.object({
  postalCode: envelopeText(10),
  address1: envelopeText(80),
  address2: envelopeText(80),
  organizationLine1: envelopeText(40),
  organizationLine2: envelopeText(40),
  name: envelopeText(40),
});

/** POST /forms/envelopes の本文（封筒の PDF を作る） */
export const renderEnvelopeApiSchema = z
  .object({
    size: z.enum(ENVELOPE_SIZES).default("naga3"),
    kind: z.enum(ENVELOPE_KINDS),
    recipient: envelopeRecipientApiSchema.optional(),
    /**
     * 宛先をまとめて渡すとき（一括印刷・100 件まで）。宛先ごとに送る封筒（both なら続けて返信用封筒）を刷る。
     * 1 つの PDF の中では封筒の大きさは 1 つ（`@page` が 1 つのため）。recipient と同時には渡さない
     */
    recipients: z.array(envelopeRecipientApiSchema).min(1).max(ENVELOPE_BATCH_MAX).optional(),
    /** 無ければ差出人の欄を刷らない */
    sender: envelopeSenderApiSchema.optional(),
    returnTo: envelopeReturnToApiSchema.optional(),
    /** 在中の印（「訪問看護報告書在中」など）。無ければ刷らない */
    enclosure: z.string().trim().max(20).optional(),
    /** 位置の調整（mm。プリンターのずれを直す） */
    offset: z
      .object({ xMm: z.number().min(-20).max(20), yMm: z.number().min(-20).max(20) })
      .default({ xMm: 0, yMm: 0 }),
  })
  .superRefine((v, ctx) => {
    if (v.recipient && v.recipients) ctx.addIssue({ code: "custom", path: ["recipients"], message: "宛先は 1 つか配列のどちらかです" });
    if (v.kind !== "return" && !v.recipient && !v.recipients) ctx.addIssue({ code: "custom", path: ["recipient"], message: "宛先が要ります" });
    if (v.kind !== "send" && !v.returnTo) ctx.addIssue({ code: "custom", path: ["returnTo"], message: "返信用の宛先が要ります" });
  });

export type EnvelopeRecipient = z.infer<typeof envelopeRecipientApiSchema>;
export type EnvelopeSender = z.infer<typeof envelopeSenderApiSchema>;
export type EnvelopeReturnTo = z.infer<typeof envelopeReturnToApiSchema>;
export type RenderEnvelopeInput = z.infer<typeof renderEnvelopeApiSchema>;
