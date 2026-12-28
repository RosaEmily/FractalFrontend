import type { RouteLocationRaw } from "vue-router";

/** Acción de un estado o de un cierre: `to` (ruta), `href` (enlace) o ninguno (botón). */
export interface PageAction {
  label: string;
  /** Identifica el botón en el evento `action`. */
  key?: string;
  to?: RouteLocationRaw;
  href?: string;
}
