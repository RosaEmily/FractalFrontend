/**
 * Reconfirmación de identidad para acciones que cambian información.
 *
 * Cuando la API responde 428 `REAUTH_REQUIRED`, el cliente HTTP pide un token
 * de un solo uso a quien haya registrado el manejador (el diálogo global) y
 * reintenta la petición UNA vez con él. Este módulo solo guarda ese enlace:
 * así el cliente HTTP no depende de Vue ni de Pinia.
 */
export const REAUTH_HEADER = "X-Reauth-Token";

export interface ReauthContext {
  /** El usuario tiene doble factor activo: además de la contraseña se pide el código. */
  mfa: boolean;
}

export type ReauthHandler = (context: ReauthContext) => Promise<string | null>;

let handler: ReauthHandler | null = null;

export const setReauthHandler = (next: ReauthHandler | null) => {
  handler = next;
};

/** Token nuevo, o `null` si no hay manejador o la persona canceló. */
export const requestReauth = (
  context: ReauthContext,
): Promise<string | null> =>
  handler ? handler(context) : Promise.resolve(null);
