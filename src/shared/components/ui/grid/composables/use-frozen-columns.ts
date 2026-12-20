import { reactive } from "vue";

const STORAGE_KEY = "admin.grid.frozen-columns";

export type FrozenSide = "left" | "right";

/** Sin preferencia guardada, ambos lados quedan fijos. */
const DEFAULTS: Record<FrozenSide, boolean> = { left: true, right: true };

const read = (): Record<FrozenSide, boolean> => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return {
      left: typeof saved.left === "boolean" ? saved.left : DEFAULTS.left,
      right: typeof saved.right === "boolean" ? saved.right : DEFAULTS.right,
    };
  } catch {
    return { ...DEFAULTS };
  }
};

/**
 * Módulo-nivel: todas las grillas comparten la preferencia y la recuerdan.
 * `left` = columna de selección, `right` = columna de acciones.
 */
const frozen = reactive(read());

export function useFrozenColumns() {
  const toggle = (side: FrozenSide) => {
    frozen[side] = !frozen[side];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...frozen }));
    } catch {
      /* sin almacenamiento: la preferencia vale solo para esta visita */
    }
  };

  return { frozen, toggle };
}
