import dayjs from "dayjs";
import { z } from "zod";
import { parseSalary } from "./salary";

/** Una oferta no puede publicarse en el futuro: `YYYY-MM-DD` ≤ hoy. */
export const isNotFutureDate = (value: string | null | undefined) =>
  !value || !dayjs(value).isAfter(dayjs(), "day");

/** Esquema compartido por crear y actualizar oferta laboral. */
export const jobOfferSchema = z.object({
  title: z
    .string({ message: "El puesto es obligatorio" })
    .min(3, { message: "Debe tener al menos 3 caracteres" })
    .max(255, { message: "No puede tener más de 255 caracteres" }),
  company: z.string().max(255).nullable().optional(),
  location: z.string().max(255).nullable().optional(),
  url: z
    .string()
    .url({ message: "Debe ser una URL válida" })
    .max(255)
    .nullable()
    .optional(),
  source: z.string().max(255).nullable().optional(),
  description: z
    .string()
    .max(20000, { message: "No puede tener más de 20 000 caracteres" })
    .nullable()
    .optional(),
  salary: z
    .string()
    .max(255)
    .nullable()
    .optional()
    .refine((value) => {
      const salary = parseSalary(value);
      return !salary || salary.max === null || salary.min === null || salary.max >= salary.min;
    }, "El monto «Hasta» no puede ser menor que «Desde»."),
  employment_type: z.string().max(255).nullable().optional(),
  posted_at: z
    .string()
    .refine(isNotFutureDate, {
      message: "La fecha de publicación no puede ser futura",
    })
    .nullable()
    .optional(),
});
