import { z } from "zod";

/*
 * El login NO valida la política de contraseñas (largo mínimo, etc.): sería
 * revelarle al atacante la forma de las credenciales válidas. Solo se exige
 * que el campo no venga vacío; de la credencial se encarga la API.
 */
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Ingresa tu correo")
    .email("Correo inválido")
    .max(150, "Máximo 150 caracteres"),
  password: z
    .string()
    .min(1, "Ingresa tu contraseña")
    .max(1024, "Contraseña demasiado larga"),
});
