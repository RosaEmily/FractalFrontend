/**
 * Traduce un fallo de las pantallas de acceso (`error.code` + estado HTTP) al
 * aviso que dice qué pasó y qué hacer. Lo que no está aquí se muestra con el
 * mensaje de la API tal cual (`null`).
 */
import { ErrorCode } from "@/shared/constants/error-code";
import type { AuthIconName } from "../constants/icons";

export interface AuthFailure {
  /** `error.code` de la API, o uno de `AuthFrontError`. */
  code?: string | number;
  httpCode?: number;
  message?: string | null;
}

/** Fallos que detecta el propio front (no vienen de la API). */
export const AuthFrontError = {
  PROFILE_UNAVAILABLE: "PROFILE_UNAVAILABLE",
  ACCESS_UNCONFIRMED: "ACCESS_UNCONFIRMED",
  CODE_EMPTY: "CODE_EMPTY",
} as const;

export type AuthAlertContext = "login" | "mfa" | "resend" | "forgot" | "reset";

export interface AuthAlert {
  tone: "bad" | "warn" | "server" | "good";
  icon: AuthIconName;
  title: string;
  text: string;
  /** Etiqueta del botón que reenvía el formulario. */
  retry?: string;
}

const alert = (
  tone: AuthAlert["tone"],
  icon: AuthIconName,
  title: string,
  text: string,
  retry?: string,
): AuthAlert => ({ tone, icon, title, text, ...(retry && { retry }) });

const WAIT_MINUTES = "Espera unos minutos antes de volver a probar.";

const tooMany = (message: string): AuthAlert => {
  let text = message || WAIT_MINUTES;
  if (/segundos/i.test(message)) text = "Espera unos segundos antes de volver a probar.";
  else if (/demasiados intentos|demasiadas solicitudes/i.test(message)) text = WAIT_MINUTES;
  return alert("warn", "clock", "Demasiados intentos seguidos", text);
};

const serverAlert = (context: AuthAlertContext): AuthAlert => {
  switch (context) {
    case "forgot":
      return alert("server", "server", "No pudimos enviar el enlace", "El problema es nuestro. Inténtalo en un momento.", "Reintentar");
    case "reset":
      return alert("server", "server", "No pudimos guardar tu contraseña", "Sigue siendo la anterior. Inténtalo en un momento.", "Reintentar");
    case "resend":
      return alert("server", "server", "No pudimos reenviar el código", "Espera un momento e inténtalo de nuevo.");
    case "mfa":
      return alert("server", "server", "Algo falló de nuestro lado", "Inténtalo de nuevo en un momento.");
    default:
      return alert("server", "server", "Algo falló de nuestro lado", "No es tu correo ni tu contraseña. Inténtalo de nuevo en un momento.");
  }
};

export const toAuthAlert = (
  context: AuthAlertContext,
  failure: AuthFailure | null | undefined,
  online = true,
): AuthAlert | null => {
  if (!failure) return null;
  const { code, httpCode, message } = failure;

  switch (code) {
    case ErrorCode.CAPTCHA_REQUIRED:
      return alert("warn", "info", "Falta el código de la imagen", "Cópialo en su campo y vuelve a intentar.");
    case ErrorCode.CAPTCHA_INVALID:
      return alert("warn", "refresh", "El código de la imagen no coincide", "Te mostramos una imagen nueva. Cópiala otra vez.");
    case ErrorCode.MAX_SESSIONS_EXCEEDED:
      return alert("warn", "dev", "Llegaste al límite de sesiones", "Cierra sesión en otro dispositivo, o desde Mi cuenta → Sesiones activas donde sigas conectado.");
    case ErrorCode.MFA_CHALLENGE_EXPIRED:
      return alert("warn", "clock", "La verificación venció", "Por seguridad, vuelve a iniciar sesión.");
    case ErrorCode.MFA_CODE_INVALID:
      return alert("bad", "key", "El código no coincide o venció", "Revisa el último correo que te llegó o pide uno nuevo.");
    case AuthFrontError.PROFILE_UNAVAILABLE:
      return alert("server", "server", "No pudimos cargar tu perfil", "Tus datos son correctos. Vuelve a intentarlo en unos segundos.", "Reintentar");
    case ErrorCode.NETWORK_ERROR:
      if (context === "mfa")
        return alert("server", "offline", "No pudimos conectar", "Tu código sigue aquí: pulsa «Verificar e ingresar».");
      return online
        ? alert("server", "offline", "No pudimos conectar", "Revisa tu red e inténtalo de nuevo. Lo que escribiste sigue aquí.")
        : alert("server", "offline", "Sin conexión a internet", "Revisa tu red. Lo que escribiste sigue aquí.");
    case "UNKNOWN_ERROR":
      return serverAlert(context);
  }

  if (httpCode === 429) return tooMany(message ?? "");
  if (httpCode === 503)
    return alert("server", "tool", "Estamos en mantenimiento", "El acceso vuelve en unos minutos.", "Volver a probar");
  if (httpCode !== undefined && httpCode >= 500) return serverAlert(context);
  // La API responde 401 `UNAUTHORIZED` a las credenciales erradas.
  if (context === "login" && httpCode === 401)
    return alert("bad", "key", "El correo o la contraseña no coinciden", "Revísalos y fíjate si tienes activado Bloq Mayús.");
  if (context === "resend")
    return serverAlert(context);

  return null;
};
