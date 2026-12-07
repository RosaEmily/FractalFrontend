/** Diseños base del PDF; deben coincidir con CertificateDesign::OPTIONS del backend. */
export const CERTIFICATE_DESIGNS = [
  { value: "clasico", label: "Clásico (crema y naranja)" },
  { value: "moderno", label: "Moderno (blanco con barras)" },
  { value: "elegante", label: "Elegante (crema, azul y dorado)" },
  { value: "tecnico", label: "Técnico (plano milimetrado)" },
] as const;

export const DEFAULT_CERTIFICATE_DESIGN = "clasico";

/** Color de acento de cada diseño (el del backend); sirve de valor inicial del selector. */
export const DESIGN_ACCENT: Record<string, string> = {
  clasico: "#E94E1B",
  moderno: "#E94E1B",
  elegante: "#B08A2E",
  tecnico: "#0B6E99",
};

/** Textos que la plantilla puede cambiar; vacío = el valor por defecto. */
export const DEFAULT_KICKER = "AUTODESK AUTHORIZED TRAINING CENTER";
export const DEFAULT_CITY = "Lima";
