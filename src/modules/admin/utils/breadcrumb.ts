export interface Crumb {
  label: string;
  /** Nombre de ruta; sin él, el paso es solo texto. */
  to?: string;
}

/**
 * Migas a partir del título de la ruta («Grupo | Módulo | Acción») y su nombre
 * (`modulo.accion`). Solo enlazan «Inicio» y el listado del módulo: un grupo no
 * tiene pantalla propia.
 */
export const buildBreadcrumb = (
  title: string | undefined,
  name: string,
  exists: (name: string) => boolean,
): Crumb[] => {
  const parts = title?.split("|").map((part) => part.trim()).filter(Boolean) ?? [];
  if (name === "admin-home" || !parts.length) return [];

  const list = name.replace(/\.[^.]+$/, ".list");
  // En el listado, «Lista» sobra: el módulo ya es la pantalla actual.
  if (name === list && parts.length > 1) parts.pop();

  const crumbs: Crumb[] = parts.map((label) => ({ label }));
  const moduleCrumb = crumbs[crumbs.length - 2];
  if (name !== list && moduleCrumb && exists(list)) moduleCrumb.to = list;

  return [{ label: "Inicio", to: "admin-home" }, ...crumbs];
};
