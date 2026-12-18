/** Iniciales de las dos primeras palabras: "Ana María Pérez" → "AM". */
export const initialsOf = (name: string | null | undefined, count = 2): string =>
  (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, count)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

/** Iniciales de nombre y apellido por separado: ("Ana", "Pérez") → "AP". */
export const initialsFromParts = (first?: string | null, last?: string | null): string =>
  `${(first ?? "").trim().charAt(0)}${(last ?? "").trim().charAt(0)}`.toUpperCase();
