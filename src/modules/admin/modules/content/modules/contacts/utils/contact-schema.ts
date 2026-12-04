import { z } from "zod";

import { STRING_REGEX } from "@/shared/constants/zod";
import { FULL_ADDRESS_MESSAGE, isFullAddress } from "@/shared/utils/address";

/** Quita lo que no cuenta al validar un teléfono (espacios, guiones, paréntesis). */
const digitsOf = (value: string) => value.replace(/[\s\-()]/g, "");

/** Mismas reglas que el backend (`DeliverableEmail`, `PeruvianPhone`); el dominio solo lo comprueba la API. */
export const contactSchema = z
  .object({
    description: z
      .string({ message: "La descripción es obligatoria" })
      .trim()
      .min(3, { message: "Debe tener al menos 3 caracteres" })
      .max(255, { message: "No puede tener más de 255 caracteres" })
      .regex(/[\p{L}\d]/u, { message: "Debe contener letras o números" }),
    type: z.enum(["email", "mobile", "phone", "address", "other"], {
      message: "Debes seleccionar un tipo",
    }),
    value: z
      .string({ message: "El valor es obligatorio" })
      .trim()
      .min(3, { message: "Debe tener al menos 3 caracteres" })
      .max(255, { message: "No puede tener más de 255 caracteres" }),
    isFavorite: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const fail = (message: string) =>
      ctx.addIssue({ code: "custom", path: ["value"], message });

    if (data.type === "email" && !STRING_REGEX.emailStrict.test(data.value)) {
      fail("Escribe un correo válido. Ej.: contacto@empresa.com");
    }
    if (
      data.type === "mobile" &&
      !STRING_REGEX.mobilePe.test(digitsOf(data.value))
    ) {
      fail(
        "El celular debe tener 9 dígitos y empezar en 9 (con o sin +51). Ej.: 987 654 321",
      );
    }
    if (
      data.type === "phone" &&
      !STRING_REGEX.landlinePe.test(digitsOf(data.value))
    ) {
      fail(
        "El fijo debe incluir el código de ciudad. Ej.: 01 234 5678 (Lima) o 054 123456",
      );
    }
    if (data.type === "address" && !isFullAddress(data.value)) {
      fail(FULL_ADDRESS_MESSAGE);
    }
    if (data.type === "other" && !/[\p{L}\d]/u.test(data.value)) {
      fail("Debe contener letras o números");
    }
  });
