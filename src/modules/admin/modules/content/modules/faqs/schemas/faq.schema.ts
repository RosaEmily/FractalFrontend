import { z } from "zod";
import { richPlainText } from "@/shared/utils/rich-text";

/** Tope del HTML de la respuesta; el mismo que valida la API (`max:20000`). */
export const FAQ_ANSWER_MAX = 20000;

/** Reglas de pregunta y respuesta, iguales al crear y al editar. */
export const faqSchema = z.object({
  question: z
    .string({ message: "La pregunta es obligatoria" })
    .min(6, { message: "Debe tener al menos 6 caracteres" })
    .max(255, { message: "No puede tener más de 255 caracteres" }),
  answer: z
    .string({ message: "La respuesta es obligatoria" })
    .max(FAQ_ANSWER_MAX, { message: "La respuesta es demasiado larga" })
    .refine((html) => richPlainText(html).length >= 6, {
      message: "Debe tener al menos 6 caracteres",
    }),
});
