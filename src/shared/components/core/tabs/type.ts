export type TabsCoreValue = string | number;

export type TabsCoreVariant =
  | "underline"
  | "pill"
  | "segmented"
  | "segmented-round";

export interface TabsCoreItem {
  value: TabsCoreValue;
  label: string;
  /** Se añade a la etiqueta: chip en `underline`, " (n)" en las demás variantes. */
  count?: number | null;
  /** Icono MDI (path) a la izquierda de la etiqueta. */
  icon?: string;
  /** Punto de error junto a la etiqueta. */
  error?: boolean;
  disabled?: boolean;
}

export interface TabsCoreProps {
  items: readonly TabsCoreItem[];
  variant?: TabsCoreVariant;
  ariaLabel?: string;
  /** Texto (title) del punto de error. */
  errorLabel?: string;
}
