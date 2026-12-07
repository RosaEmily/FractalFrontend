import dayjs from "dayjs";

/**
 * Helpers de SUGERENCIA de UI del admin (nombre/fecha de la siguiente clase,
 * reparto parejo de pesos). No deciden nada de negocio: estados, sumas de pesos
 * y aprobación los calcula el backend y llegan en los recursos.
 */

/** Los pesos de un curso deben sumar esto; la API lo impone. */
export const TARGET_WEIGHT = 100;

const round2 = (value: number): number => Math.round(value * 100) / 100;

/**
 * Reparte `total` en `count` partes iguales con 2 decimales. El resto de los
 * centésimos va a la última parte para que la suma sea exacta (3 partes de
 * 100 → 33.33, 33.33, 33.34).
 */
export const splitEvenly = (count: number, total = TARGET_WEIGHT): number[] => {
  if (count <= 0) return [];
  const base = Math.floor((total / count) * 100) / 100;
  const parts = Array<number>(count).fill(base);
  parts[count - 1] = round2(total - base * (count - 1));
  return parts;
};

/** Siguiente número de sesión según los nombres existentes ("Sesión 3" → 4). */
export const nextSessionNumber = (names: (string | null | undefined)[]) => {
  const numbers = names.map((name) => {
    const match = /^\s*sesi[oó]n\s+(\d+)\s*$/i.exec(name ?? "");
    return match ? Number(match[1]) : 0;
  });
  return Math.max(0, ...numbers) + 1;
};

/** Nombre sugerido para la siguiente clase del horario. */
export const nextSessionName = (names: (string | null | undefined)[]) =>
  `Sesión ${nextSessionNumber(names)}`;

/**
 * Fecha propuesta para la siguiente clase: una semana después de la última ya
 * cargada del horario; sin clases, la `fallback` (próxima fecha de su día).
 */
export const nextSessionDate = (
  existingDates: (string | null | undefined)[],
  fallback: string,
): string => {
  const valid = existingDates.filter((d): d is string => !!d).sort();
  const last = valid[valid.length - 1];
  return last ? dayjs(last).add(7, "day").format("YYYY-MM-DD") : fallback;
};

/** ¿La fecha ya está ocupada por otra clase del horario? (`YYYY-MM-DD`). */
export const isDuplicateDate = (
  date: string | null | undefined,
  existingDates: (string | null | undefined)[],
): boolean =>
  !!date &&
  existingDates.some((d) => !!d && dayjs(d).format("YYYY-MM-DD") === date);

/** Hoy en `YYYY-MM-DD`, el formato de los pickers de fecha del admin. */
export const todayIso = (): string => dayjs().format("YYYY-MM-DD");

/** Precio con símbolo y los decimales de la moneda: "S/ 1,250.00". */
export const formatMoney = (
  amount: number | null | undefined,
  symbol: string | null | undefined,
  decimals = 2,
): string => {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "";
  }
  const number = amount.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return symbol ? `${symbol} ${number}` : number;
};
