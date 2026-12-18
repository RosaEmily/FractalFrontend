export type TabsCoreValue = string | number;

export type TabsCoreVariant =
  | "underline"
  | "pill"
  | "segmented"
  | "segmented-round";

export interface TabsCoreItem {
  value: TabsCoreValue;
  label: string;
  /** Se añade a la etiqueta como " (n)". */
  count?: number | null;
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
