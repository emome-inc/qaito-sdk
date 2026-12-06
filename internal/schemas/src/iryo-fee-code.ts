import { z } from "zod";

export const iryoFeeCodeRowSchema = z.object({
  code: z.string().regex(/^5\d{8}$/),
  name: z.string().min(1),
  amount_type: z.enum(["1", "3", "5"]),
  amount: z.string().regex(/^\d{1,7}(?:\.\d{1,2})?$/),
  effective_from: z.string().date(),
  effective_until: z.string().date().nullable(),
  raw: z.array(z.string()).length(72),
}).refine(r => !r.effective_until || r.effective_until >= r.effective_from);
