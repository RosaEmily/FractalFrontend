import { z } from "zod";

/**
 * Misma política que `StrongPassword` de la API: 8 a 72 caracteres, con al
 * menos una letra y un número. Solo para crear o cambiar la contraseña; el
 * login no la valida.
 */
export const strongPassword = (requiredMessage = "La contraseña es obligatoria") =>
  z
    .string({ message: requiredMessage })
    .min(8, { message: "Debe tener al menos 8 caracteres" })
    .max(72, { message: "No puede tener más de 72 caracteres" })
    .regex(/\p{L}/u, { message: "Debe incluir al menos una letra" })
    .regex(/\d/, { message: "Debe incluir al menos un número" });

/**
 * Política estricta de `StrongPassword(strict: true)` en la API, para que el
 * usuario cambie su propia contraseña: 10 a 72, mayúscula, minúscula, número y
 * símbolo, sin tres caracteres iguales seguidos.
 */
export const STRICT_PASSWORD_MIN = 10;

export const strictPassword = (requiredMessage = "La contraseña es obligatoria") =>
  z
    .string({ message: requiredMessage })
    .min(STRICT_PASSWORD_MIN, { message: `Debe tener al menos ${STRICT_PASSWORD_MIN} caracteres` })
    .max(72, { message: "No puede tener más de 72 caracteres" })
    .regex(/\p{Ll}/u, { message: "Debe incluir una minúscula" })
    .regex(/\p{Lu}/u, { message: "Debe incluir una mayúscula" })
    .regex(/\d/, { message: "Debe incluir un número" })
    .regex(/[^\p{L}\d]/u, { message: "Debe incluir un símbolo" })
    .refine((v) => !/(.)\1\1/u.test(v), { message: "No repitas el mismo carácter tres veces seguidas" });

/** Contraseña temporal que cumple `strongPassword`: 12 caracteres, con letras y números, sin símbolos confusos. */
export function generatePassword(length = 12): string {
  const letters = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const randomInt = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  const pick = (set: string) => set.charAt(randomInt() % set.length);
  const chars = [pick(letters), pick(digits)];
  while (chars.length < length) chars.push(pick(letters + digits));
  // Mezcla para que letra y número no queden siempre al inicio.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt() % (i + 1);
    [chars[i], chars[j]] = [chars[j] as string, chars[i] as string];
  }
  return chars.join("");
}
