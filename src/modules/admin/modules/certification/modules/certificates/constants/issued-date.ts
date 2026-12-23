import dayjs from "dayjs";
import { z } from "zod";

/** Misma regla que la API: no futura respecto al "hoy" del navegador. */
export const issuedDateSchema = z
  .string()
  .nullable()
  .optional()
  .refine(
    (value) => !value || value <= dayjs().format("YYYY-MM-DD"),
    "La fecha de emisión no puede ser futura.",
  );
