import { z } from "zod";

export const bannerFormSchema = z.object({
  alt_desktop: z.string().max(255).nullable().optional(),
  alt_mobile: z.string().max(255).nullable().optional(),
  tag: z.string().max(255).nullable().optional(),
  kicker: z.string().max(255).nullable().optional(),
  title: z.string().max(255).nullable().optional(),
  sub: z.string().max(1000).nullable().optional(),
  cta: z.string().max(255).nullable().optional(),
  cta2: z.string().max(255).nullable().optional(),
  dark: z.boolean(),
  order: z
    .number()
    .int()
    .min(0, { message: "No puede ser negativo" })
    .max(9999, { message: "Valor demasiado alto" })
    .nullable()
    .optional(),
  offer_id: z.number().nullable().optional(),
});
