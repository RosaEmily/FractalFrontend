import { describe, expect, it } from "vitest";
import { toAuthAlert, type AuthAlertContext, type AuthFailure } from "@/modules/auth/utils/auth-alert";
import { ErrorCode } from "@/shared/constants/error-code";

const title = (context: AuthAlertContext, failure: AuthFailure) => toAuthAlert(context, failure)?.title;

describe("toAuthAlert", () => {
  it.each([
    [{ code: ErrorCode.UNAUTHORIZED, httpCode: 401 }, "El correo o la contraseña no coinciden"],
    [{ code: ErrorCode.CAPTCHA_REQUIRED }, "Falta el código de la imagen"],
    [{ code: ErrorCode.CAPTCHA_INVALID, httpCode: 422 }, "El código de la imagen no coincide"],
    [{ code: ErrorCode.MAX_SESSIONS_EXCEEDED, httpCode: 403 }, "Llegaste al límite de sesiones"],
    [{ code: ErrorCode.MFA_CHALLENGE_EXPIRED }, "La verificación venció"],
    [{ code: "PROFILE_UNAVAILABLE" }, "No pudimos cargar tu perfil"],
    [{ code: "UNKNOWN_ERROR" }, "Algo falló de nuestro lado"],
    [{ code: "UNEXPECTED_ERROR", httpCode: 500 }, "Algo falló de nuestro lado"],
    [{ code: "APPLICATION_ERROR", httpCode: 503 }, "Estamos en mantenimiento"],
    [{ code: "RATE_LIMIT_EXCEEDED", httpCode: 429 }, "Demasiados intentos seguidos"],
  ])("login %o", (failure, expected) => {
    expect(title("login", failure)).toBe(expected);
  });

  it.each([
    ["¡Ups! Has hecho demasiadas solicitudes. Intenta nuevamente más tarde.", "Espera unos minutos antes de volver a probar."],
    ["Demasiados intentos. Espera unos minutos e inténtalo de nuevo.", "Espera unos minutos antes de volver a probar."],
    ["Demasiados intentos. Inténtalo de nuevo en unos segundos.", "Espera unos segundos antes de volver a probar."],
    ["Pediste demasiados códigos. Inicia sesión de nuevo más tarde.", "Pediste demasiados códigos. Inicia sesión de nuevo más tarde."],
    ["Espera un momento antes de pedir otro código.", "Espera un momento antes de pedir otro código."],
  ])("429: %s", (message, text) => {
    expect(toAuthAlert("mfa", { code: "TOO_MANY_REQUESTS", httpCode: 429, message })?.text).toBe(text);
  });

  it("distingue sin internet de servidor inalcanzable", () => {
    const failure = { code: ErrorCode.NETWORK_ERROR, httpCode: 0 };
    expect(toAuthAlert("login", failure, false)?.title).toBe("Sin conexión a internet");
    expect(toAuthAlert("login", failure, true)?.title).toBe("No pudimos conectar");
    expect(toAuthAlert("mfa", failure)?.text).toContain("Tu código sigue aquí");
  });

  it("cada pantalla explica su propio fallo de servidor", () => {
    expect(title("forgot", { httpCode: 500 })).toBe("No pudimos enviar el enlace");
    expect(title("reset", { httpCode: 500 })).toBe("No pudimos guardar tu contraseña");
    expect(title("resend", { httpCode: 500 })).toBe("No pudimos reenviar el código");
    expect(title("mfa", { code: ErrorCode.MFA_CODE_INVALID, httpCode: 422 })).toBe("El código no coincide o venció");
  });

  it("deja pasar el mensaje de la API cuando no hay traducción", () => {
    expect(toAuthAlert("reset", { code: "VALIDATION_ERROR", httpCode: 422 })).toBeNull();
    expect(toAuthAlert("login", { code: "ACCESS_UNCONFIRMED" })).toBeNull();
    expect(toAuthAlert("login", null)).toBeNull();
  });
});
