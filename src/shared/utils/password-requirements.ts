import { STRICT_PASSWORD_MIN } from "@/shared/utils/password-schema";

export interface PasswordRequirement {
  label: string;
  ok: boolean;
}

/** Largo máximo que acepta la API (bcrypt ignora lo que pase de 72 bytes). */
const MAX_LENGTH = 72;

/**
 * Requisitos de la política estricta (`StrongPassword(strict: true)`), para
 * marcarlos en vivo. Con `current` se agrega "distinta de la actual", que solo
 * aplica cuando el usuario cambia su propia contraseña.
 */
export const passwordRequirements = (
  value: string,
  current?: string | null,
): PasswordRequirement[] => {
  const list: PasswordRequirement[] = [
    { label: `${STRICT_PASSWORD_MIN}+ caracteres`, ok: value.length >= STRICT_PASSWORD_MIN && value.length <= MAX_LENGTH },
    { label: "Una mayúscula", ok: /\p{Lu}/u.test(value) },
    { label: "Una minúscula", ok: /\p{Ll}/u.test(value) },
    { label: "Un número", ok: /\d/.test(value) },
    { label: "Un símbolo (!?#$…)", ok: /[^\p{L}\d]/u.test(value) },
    { label: "Sin repetir 3 iguales", ok: !!value && !/(.)\1\1/u.test(value) },
  ];

  if (current !== undefined) {
    list.push({ label: "Distinta de la actual", ok: !!value && value !== (current ?? "") });
  }

  return list;
};
