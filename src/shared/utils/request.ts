import { ErrorCode } from "@/shared/constants/error-code";
import { BusinessError } from "@/shared/errors/business.error";
import { isUncertainFailure } from "@/shared/utils/uncertain-failure";
import { useAlertStore } from "@/shared/stores/useAlertStore";
import type {
  SafeRequest,
  SafeRequestOptions,
  SafeRequestError,
} from "@/shared/interface/request";

/**
 * ¿El mensaje de la API/red sirve para mostrárselo al usuario tal cual?
 *
 * Sí en 4xx (validación, negocio: "supera el máximo…") y cuando no hubo
 * respuesta (código 0, con texto propio en español). No en 401/429/5xx: esos
 * los atiende la redirección o la pantalla de estado, y su texto es técnico.
 */
const showsOwnMessage = (httpCode?: number): boolean =>
  httpCode === undefined || httpCode === 0 || (httpCode >= 400 && httpCode < 500 && httpCode !== 401 && httpCode !== 429);

export async function safeRequest<T>(
  action: () => Promise<T>,
  options: SafeRequestOptions = {},
): Promise<SafeRequest<T>> {
  const { showAlert = true } = options;
  try {
    const data = await action();
    return { status: true, data, error: null };
  } catch (e: unknown) {
    /*
     * ⛔ Petición CANCELADA, no fallida.
     *
     * `ApiRequest` deduplica por endpoint: si la misma petición se pide otra vez
     * antes de responder, aborta la anterior y la rechaza con `null`. Eso es
     * flujo normal —pasa siempre que dos pantallas piden lo mismo al montar— y
     * tratarlo como error llenaba la consola de `Error: null` y, con
     * `showAlert`, sacaba un cartel de fallo por una petición que nadie esperaba
     * ya.
     *
     * Se devuelve `status: false` con `data: null`: quien llama ya contempla ese
     * caso (`data ?? []`), y la respuesta buena llega por la petición que la
     * reemplazó.
     */
    if (e === null) {
      return {
        status: false,
        data: null,
        error: {
          code: ErrorCode.REQUEST_CANCELLED,
          message: "",
          details: {},
        },
      };
    }

    // La persona canceló la reconfirmación: no es un fallo, no hay cartel ni log.
    if (e instanceof BusinessError && e.code === ErrorCode.REAUTH_CANCELLED) {
      return {
        status: false,
        data: null,
        error: {
          code: e.code,
          message: e.message,
          details: {},
          httpCode: e.httpCode,
        },
      };
    }

    const error: SafeRequestError = {
      code: "UNKNOWN_ERROR",
      message: "Ups, ocurrió algo inesperado. Por favor, intenta más tarde.",
      details: {},
    };
    if (e instanceof BusinessError && e.message) {
      error.message = e.message;
      error.code = e.code;
      error.details = e.errors;
      error.httpCode = e.httpCode;
    }
    if (showAlert) {
      const alertStore = useAlertStore();
      if (e instanceof BusinessError && e.message && showsOwnMessage(e.httpCode)) {
        alertStore.showError({ title: e.message });
      } else {
        alertStore.showGlobalError();
      }
    }
    console.error("Error:", e);
    return { status: false, error, data: null };
  }
}

export { isUncertainFailure };
