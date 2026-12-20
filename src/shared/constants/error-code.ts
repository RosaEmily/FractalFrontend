/**
 * Códigos de error de la API (`App\Shared\Enums\ErrorCode` en fractal-api).
 * Solo se declaran los que el front necesita distinguir por código; para el
 * resto basta con el mensaje que devuelve la API.
 */
export const ErrorCode = {
  /** Token faltante, inválido o expirado → hay que reiniciar sesión. */
  UNAUTHORIZED: "UNAUTHORIZED",
  /** Sesión válida, pero sin el rol necesario. NO debe cerrar la sesión. */
  INSUFFICIENT_PERMISSIONS: "INSUFFICIENT_PERMISSIONS",
  /** Cupo de sesiones simultáneas agotado. También viaja como 403. */
  MAX_SESSIONS_EXCEEDED: "MAX_SESSIONS_EXCEEDED",
  /** Código de verificación incorrecto o vencido (paso 2 del login, activar/desactivar). */
  MFA_CODE_INVALID: "MFA_CODE_INVALID",
  /** El desafío del paso 2 venció: hay que volver a poner la contraseña. */
  MFA_CHALLENGE_EXPIRED: "MFA_CHALLENGE_EXPIRED",
  /** Tras varios fallos el login exige resolver el captcha. */
  CAPTCHA_REQUIRED: "CAPTCHA_REQUIRED",
  CAPTCHA_INVALID: "CAPTCHA_INVALID",
  /** Acción sensible: falta confirmar la contraseña (y el código si hay doble factor). HTTP 428. */
  REAUTH_REQUIRED: "REAUTH_REQUIRED",
  /** Solo del front: la persona canceló la reconfirmación, no se hizo ningún cambio. */
  REAUTH_CANCELLED: "REAUTH_CANCELLED",
  /** Enlace de restablecer contraseña inválido, vencido o ya usado. */
  RESET_TOKEN_INVALID: "RESET_TOKEN_INVALID",
  /** Solo del front: no hubo respuesta del servidor (sin red, CORS, timeout). */
  NETWORK_ERROR: "NETWORK_ERROR",
  /** Solo del front: la petición GET fue reemplazada por otra idéntica (deduplicación). */
  REQUEST_CANCELLED: "REQUEST_CANCELLED",
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];
