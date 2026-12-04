import { computed, type Ref } from "vue";
import { z } from "zod";

import { strongPassword } from "@/shared/utils/password-schema";
import { withRefinements } from "@/shared/utils/zod/withRefinements";
import { lettersSpaces } from "@/shared/utils/zod/shortcuts";
import {
  AGE_LIMIT,
  isValidBirthDate,
} from "@/modules/admin/constants/age-limits";
import {
  EXPERIENCE_YEARS_LIMIT,
  MAX_SESSIONS_LIMIT,
} from "@/modules/admin/constants/numeric-limits";
import {
  documentNumberSchema,
  phoneSchema,
} from "@/modules/admin/utils/document-schema";

interface UserFormSchemaOptions {
  isTeacher: Ref<boolean>;
  isStudent: Ref<boolean>;
  documentType: Ref<string | null>;
  /** En edición la contraseña es opcional: vacía, se conserva la actual. */
  passwordOptional?: boolean;
}

/** Esquema de crear/actualizar usuario; los campos de perfil dependen de los roles. */
export function useUserFormSchema({
  isTeacher,
  isStudent,
  documentType,
  passwordOptional = false,
}: UserFormSchemaOptions) {
  return computed(() => {
    const base = {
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
      password: passwordOptional
        ? strongPassword().nullable().optional()
        : strongPassword(),
      gender: z.enum(["m", "f", "o"], {
        message: "Debes seleccionar un género",
      }),
      max_sessions: z
        .number({ message: "Debes indicar cuántas sesiones se permiten" })
        .int()
        .min(MAX_SESSIONS_LIMIT.min, {
          message: `Debes permitir al menos ${MAX_SESSIONS_LIMIT.min} sesión`,
        })
        .max(MAX_SESSIONS_LIMIT.max, {
          message: `No puedes permitir más de ${MAX_SESSIONS_LIMIT.max} sesiones`,
        }),
      roles: z
        .array(z.number())
        .min(1, { message: "Debes seleccionar al menos un rol" }),
    } as Record<string, z.ZodTypeAny>;

    // Campos que la API exige cuando el usuario tiene ficha de perfil.
    if (isTeacher.value || isStudent.value) {
      base.document_type = z.string({
        message: "El tipo de documento es obligatorio",
      });
      base.document_number = documentNumberSchema(documentType.value);

      base.phone = phoneSchema();
    }

    if (isTeacher.value) {
      base.specialty = z
        .string({ message: "La especialidad es obligatoria" })
        .min(2, { message: "Debe tener al menos 2 caracteres" })
        .max(255);
      base.experience_years = z
        .number({ message: "Los años de experiencia son obligatorios" })
        .int()
        .min(EXPERIENCE_YEARS_LIMIT.min)
        .max(EXPERIENCE_YEARS_LIMIT.max, {
          message: `No puede superar ${EXPERIENCE_YEARS_LIMIT.max} años`,
        });
      base.description = z
        .string({ message: "La descripción es obligatoria" })
        .min(3, { message: "Debe tener al menos 3 caracteres" })
        .max(1000, { message: "No puede tener más de 1000 caracteres" });
      base.academic_degree = z.string({
        message: "El título académico es obligatorio",
      });
    }

    if (isStudent.value) {
      base.education_level = z.string({
        message: "El nivel educativo es obligatorio",
      });
      base.career = z.string({ message: "La carrera es obligatoria" });
      // El calendario ya bloquea las fechas fuera de rango, pero el input
      // acepta texto: sin esta regla se podría teclear una edad inválida.
      base.birth_date = z
        .string({ message: "La fecha de nacimiento es obligatoria" })
        .refine(isValidBirthDate, {
          message: `La edad debe estar entre ${AGE_LIMIT.min} y ${AGE_LIMIT.max} años`,
        });
      base.address = z
        .string({ message: "La dirección es obligatoria" })
        .min(3, { message: "Debe tener al menos 3 caracteres" })
        .max(255, { message: "No puede tener más de 255 caracteres" });
    }

    return z.object(base).passthrough();
  });
}
