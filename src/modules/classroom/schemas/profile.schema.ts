import { z } from "zod";
import {
  AGE_LIMIT,
  isValidBirthDate,
} from "@/modules/admin/constants/age-limits";
import { STRING_REGEX } from "@/shared/constants/zod";

/**
 * Misma validación que `UpdateProfileRequest` de la API: el front la avisa al
 * lado de cada campo antes de enviar, pero la API sigue siendo la que manda.
 */
const EXPERIENCE_YEARS_MAX = 80;

/** Vacío ("" o solo el prefijo) equivale a "sin dato": borrar un campo es válido. */
const blank = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

const optionalText = (label: string, min: number, max: number) =>
  z.preprocess(
    blank,
    z
      .string()
      .trim()
      .min(min, `${label}: mínimo ${min} caracteres`)
      .max(max, `${label}: máximo ${max} caracteres`)
      .nullable()
      .optional(),
  );

const personName = (label: string) =>
  z
    .string({ message: `${label} es obligatorio` })
    .trim()
    .min(2, `${label} debe tener al menos 2 caracteres`)
    .max(100, `${label} es demasiado largo`)
    .regex(
      /^[\p{L} .'-]+$/u,
      `${label} solo admite letras, espacios, punto, apóstrofo y guion`,
    );

export const aulaProfileSchema = z
  .object({
    first_name: personName("El nombre"),
    last_name: personName("El apellido"),
    gender: z
      .enum(["m", "f", "o"], { message: "Selecciona un género" })
      .nullable()
      .optional(),
    phone: z.preprocess((value) => {
      const text =
        typeof value === "string" ? value.replace(/[\s-]/g, "") : value;
      return text === "" || text === "+51" ? null : text;
    }, z.string().regex(STRING_REGEX.mobilePe, "Debe ser un móvil peruano de 9 dígitos que empiece en 9").nullable().optional()),
    address: optionalText("La dirección", 3, 255),
    birth_date: z.preprocess(
      blank,
      z
        .string()
        .refine(
          isValidBirthDate,
          `Debes tener entre ${AGE_LIMIT.min} y ${AGE_LIMIT.max} años`,
        )
        .nullable()
        .optional(),
    ),
    education_level: z.string().nullable().optional(),
    career: z.string().nullable().optional(),
    other_career: optionalText("La carrera", 2, 100),
    specialty: optionalText("La especialidad", 2, 150),
    experience_years: z
      .number({ message: "Indica un número" })
      .int("Debe ser un número entero")
      .min(0, "No puede ser negativo")
      .max(EXPERIENCE_YEARS_MAX, "Los años de experiencia no parecen válidos")
      .nullable()
      .optional(),
    description: optionalText("La biografía", 3, 1000),
    academic_degree: z.string().nullable().optional(),
    other_academic_degree: optionalText("El grado", 2, 100),
  })
  .superRefine((data, ctx) => {
    if (data.career === "other" && !data.other_career) {
      ctx.addIssue({
        code: "custom",
        path: ["other_career"],
        message: "Indica cuál es tu carrera",
      });
    }
    if (data.academic_degree === "other" && !data.other_academic_degree) {
      ctx.addIssue({
        code: "custom",
        path: ["other_academic_degree"],
        message: "Indica cuál es tu grado académico",
      });
    }
  });
