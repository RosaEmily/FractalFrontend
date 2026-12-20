import { z } from "zod";

/**
 * Política estricta de `StrongPassword(strict: true)` en la API, para cambiar la
 * contraseña propia y para la que fija un administrador: 10 a 72, mayúscula, minúscula, número y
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

/**
 * Contraseña temporal que cumple `strictPassword`: 14 caracteres con
 * mayúscula, minúscula, número y símbolo, sin caracteres ambiguos ni tres
 * iguales seguidos.
 */
export function generatePassword(length = 14): string {
  const sets = [
    "abcdefghijkmnpqrstuvwxyz",
    "ABCDEFGHJKLMNPQRSTUVWXYZ",
    "23456789",
    "!?#$%&*+-=",
  ];
  const all = sets.join("");
  const randomInt = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  const pick = (set: string) => set.charAt(randomInt() % set.length);

  let password = "";
  do {
    const chars = sets.map(pick);
    while (chars.length < Math.max(length, STRICT_PASSWORD_MIN)) chars.push(pick(all));
    // Mezcla para que la clase de cada carácter no quede siempre al inicio.
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomInt() % (i + 1);
      [chars[i], chars[j]] = [chars[j] as string, chars[i] as string];
    }
    password = chars.join("");
  } while (/(.)\1\1/u.test(password));

  return password;
}
