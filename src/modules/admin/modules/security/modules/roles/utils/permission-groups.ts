interface PermissionLike {
  id: number;
  name: string;
  description: string;
}

export interface PermissionGroup<T extends PermissionLike = PermissionLike> {
  /** Recurso, ej. `CLASS_SESSIONS`. */
  key: string;
  label: string;
  items: T[];
}

/** Sufijos que son una acción sobre el recurso: `COURSES_VIEW` → `COURSES`. */
const ACTIONS = new Set([
  "VIEW",
  "CREATE",
  "UPDATE",
  "DELETE",
  "ISSUE",
  "FEATURE",
  "RESPOND",
  "REVOKE",
]);

/**
 * Recurso de un permiso. Si termina en una acción conocida se quita
 * (`CLASS_SESSIONS_VIEW` → `CLASS_SESSIONS`); si no (`OFFERS_GENERATE_SESSIONS`),
 * se usa el primer segmento.
 */
export const permissionResource = (name: string): string => {
  const parts = name.split("_");
  if (parts.length < 2) return name;
  return ACTIONS.has(parts[parts.length - 1] as string)
    ? parts.slice(0, -1).join("_")
    : (parts[0] as string);
};

const humanize = (key: string): string => {
  const text = key.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/**
 * Agrupa permisos por recurso. Un recurso compuesto con un solo permiso
 * (`REPORTS_REVENUE_VIEW`) se une al de su primer segmento (`REPORTS`) para no
 * dejar una lista de grupos de a uno.
 */
export function groupPermissions<T extends PermissionLike>(
  permissions: T[],
): PermissionGroup<T>[] {
  const byResource = new Map<string, T[]>();
  for (const permission of permissions) {
    const key = permissionResource(permission.name);
    byResource.set(key, [...(byResource.get(key) ?? []), permission]);
  }

  const merged = new Map<string, T[]>();
  for (const [key, items] of byResource) {
    const target =
      items.length === 1 && key.includes("_") ? key.split("_")[0]! : key;
    merged.set(target, [...(merged.get(target) ?? []), ...items]);
  }

  return [...merged.entries()]
    .map(([key, items]) => ({ key, label: humanize(key), items }))
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}

/** Ids del grupo con la selección completa o sin ella, conservando el resto. */
export function toggleGroup(
  selected: number[],
  groupIds: number[],
  checked: boolean,
): number[] {
  const rest = selected.filter((id) => !groupIds.includes(id));
  return checked ? [...rest, ...groupIds] : rest;
}
