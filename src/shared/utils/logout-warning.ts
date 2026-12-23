import { useAlertStore } from "@/shared/stores/useAlertStore";
import type { SafeRequestError } from "@/shared/interface/request";

/**
 * Avisa que el servidor no confirmó el cierre de sesión: la cookie HttpOnly
 * puede seguir viva. Un 401 significa que ya estaba cerrada.
 */
export function warnLogoutFailed(error: SafeRequestError | null): void {
  if (!error || error.httpCode === 401) return;
  useAlertStore().showWarning({
    title: "No pudimos cerrar tu sesión",
    content:
      "El servidor no confirmó el cierre y la sesión puede seguir activa. Vuelve a ingresar y ciérrala de nuevo, sobre todo si es un equipo compartido.",
    labelButton: "Entiendo",
  });
}
