import type { TagProps } from "primevue/tag";

/**
 * Tonos de píldora del sistema (fondo suave + texto del mismo tono).
 * Al usar `tone` el Tag va sin estilos de PrimeVue: el tamaño y la tipografía
 * los pone quien lo usa por `class`.
 */
export type TagCoreTone = "success" | "warning" | "danger" | "info" | "accent";

export interface TagCoreProps {
  value?: TagProps["value"];
  severity?: TagProps["severity"];
  tone?: TagCoreTone;
  rounded?: TagProps["rounded"];
  icon?: TagProps["icon"];
  dt?: TagProps["dt"];
  pt?: TagProps["pt"];
  ptOptions?: TagProps["ptOptions"];
  unstyled?: TagProps["unstyled"];
}
