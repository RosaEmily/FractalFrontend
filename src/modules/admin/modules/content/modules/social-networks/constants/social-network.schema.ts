import { z } from "zod";
import { STRING_REGEX } from "@/shared/constants/zod";
import { normalizeUrl } from "../../../utils/content-ux";

export const SOCIAL_NETWORK_SCHEMA = z.object({
  name: z
    .string({ message: "El nombre es obligatorio" })
    .max(50, { message: "No puede tener más de 50 caracteres" }),
  // Se completa `https://` antes de validar; la regla estricta sigue exigiendo https y dominio.
  url: z.preprocess(
    normalizeUrl,
    z
      .string({ message: "El enlace es obligatorio" })
      .regex(STRING_REGEX.urlHttps, {
        message:
          "Escribe un enlace completo que empiece con https://. Ej.: https://facebook.com/fractal",
      })
      .max(255, { message: "No puede tener más de 255 caracteres" }),
  ),
});
