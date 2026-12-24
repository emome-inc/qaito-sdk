import { z } from "zod";
export const attachNursingReportPhotoSchema = z.object({
  reportId: z.string().uuid(), clientId: z.string().uuid(), position: z.union([z.literal(1),z.literal(2)]), caption: z.string().max(40).default(""),
  filePath: z.string().min(1).max(2000), fileName: z.string().min(1).max(255), mimeType: z.enum(["image/jpeg","image/png"]),
}).strict();
export const nursingReportPhotoPositionSchema = z.object({ reportId: z.string().uuid(), position: z.coerce.number().int().min(1).max(2) }).strict();
export const nursingReportIdSchema = z.object({ reportId: z.string().uuid() }).strict();
export type AttachNursingReportPhotoInput = z.infer<typeof attachNursingReportPhotoSchema>;
export type NursingReportPhoto = { position: 1 | 2; documentId: string; caption: string; fileName: string | null; mimeType: string | null };
export type NursingReportQuoteSource = { visitDate: string; condition: string | null; comment: string | null; vitals: string[] };
export type NursingReportQuoteSources = { records: NursingReportQuoteSource[]; canNursing: boolean; canVitals: boolean };

/** reportId はURLから補い、bodyは書類の入力だけを受ける。 */
export const attachNursingReportPhotoBodySchema = attachNursingReportPhotoSchema.omit({reportId:true});
