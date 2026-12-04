import { z } from "zod";
import { strongPassword } from "@/shared/utils/password-schema";
import { withRefinements } from "@/shared/utils/zod/withRefinements";
import { lettersSpaces } from "@/shared/utils/zod/shortcuts";
import { EXPERIENCE_YEARS_LIMIT } from "@/modules/admin/constants/numeric-limits";
import {
  documentNumberSchema,
  phoneSchema,
} from "@/modules/admin/utils/document-schema";

/** Esquema del alta de instructor; depende del tipo de documento elegido. */
export const teacherCreateSchema = (documentType: string | null) =>
  z.object({
    first_name: withRefinements(
      z
        .string({ message: "El nombre es obligatorio" })
        .min(2, { message: "Debe tener al menos 2 caracteres" })
        .max(100, { message: "No puede tener más de 100 caracteres" }),
      lettersSpaces,
    ),
    last_name: withRefinements(
      z
        .string({ message: "El apellido es obligatorio" })
        .min(2, { message: "Debe tener al menos 2 caracteres" })
        .max(100, { message: "No puede tener más de 100 caracteres" }),
      lettersSpaces,
    ),
    email: z
      .string({ message: "El correo es obligatorio" })
      .email({ message: "Debes ingresar un correo válido" })
      .max(150),
    password: strongPassword(),
    gender: z.enum(["m", "f", "o"], { message: "Debes seleccionar un género" }),
    document_type: z.string({ message: "El tipo de documento es obligatorio" }),
    document_number: documentNumberSchema(documentType),
    phone: phoneSchema(),
    specialty: z
      .string({ message: "La especialidad es obligatoria" })
      .min(2, { message: "Debe tener al menos 2 caracteres" })
      .max(255),
    experience_years: z
      .number({ message: "Los años de experiencia son obligatorios" })
      .int()
      .min(EXPERIENCE_YEARS_LIMIT.min, { message: "No puede ser negativo" })
      .max(EXPERIENCE_YEARS_LIMIT.max, {
        message: `No puede superar ${EXPERIENCE_YEARS_LIMIT.max} años`,
      }),
    academic_degree: z.string({
      message: "El título académico es obligatorio",
    }),
    other_academic_degree: z.string().max(100).nullable().optional(),
    description: z
      .string({ message: "La biografía es obligatoria" })
      .min(3, { message: "Debe tener al menos 3 caracteres" })
      .max(1000, { message: "No puede tener más de 1000 caracteres" }),
  });
