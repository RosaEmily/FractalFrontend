import { z } from "zod";

/** Campo del formulario de `CrudForm`: solo se expone su `value`. */
export type OfferFormFields = Record<string, { value: unknown }>;

/** Mensaje cuando la primera clase ya pasó. */
export const CLASS_START_PAST = "El inicio de clases debe ser posterior a la fecha y hora actual.";

/** Esquema del formulario de programa (alta y edición). */
export const offerFormSchema = z
  .object({
    name: z
      .string({ message: "El campo nombre es obligatorio" })
      .min(4, { message: "Debe tener al menos 4 caracteres" })
      .max(255, { message: "No puede tener más de 255 caracteres" }),
    prefix: z
      .string({ message: "El prefijo es obligatorio" })
      .min(2, { message: "Debe tener al menos 2 caracteres" })
      .max(255, { message: "No puede tener más de 255 caracteres" }),
    type: z.enum(["course", "learning_path"], {
      message: "Debe seleccionar el tipo",
    }),
    learning_path_id: z.number().nullable().optional(),
    enrollment_start_date: z.string({
      message: "Elige el inicio de clases para calcular la matrícula",
    }),
    enrollment_end_date: z.string({
      message: "Elige el inicio de clases para calcular la matrícula",
    }),
    min_students: z
      .number({ message: "El cupo mínimo es obligatorio" })
      .min(1, { message: "El cupo mínimo debe ser al menos 1" }),
    max_students: z.number({ message: "El cupo máximo es obligatorio" }),
    price: z
      .number({ message: "El precio es obligatorio" })
      .min(0, { message: "El precio no puede ser negativo" })
      .max(99999999.99, { message: "El precio excede el máximo permitido" }),
    currency_id: z.number({ message: "Debe seleccionar una moneda" }),
  })
  .refine((data) => data.max_students >= data.min_students, {
    message: "El cupo máximo debe ser mayor o igual al mínimo",
    path: ["max_students"],
  })
  .refine((data) => data.enrollment_end_date > data.enrollment_start_date, {
    message: "La matrícula debe cerrar después de abrir",
    path: ["enrollment_end_date"],
  })
  .refine((data) => data.type !== "learning_path" || !!data.learning_path_id, {
    message: "Debe seleccionar la línea de carrera",
    path: ["learning_path_id"],
  });
