import dayjs from "dayjs";

/**
 * Lógica pura de las mejoras de UX del admin (catálogo, matrículas y
 * evaluaciones). Vive acá para poder probarla sin montar componentes.
 */

/** Los pesos de un curso deben sumar esto; la API lo impone. */
export const TARGET_WEIGHT = 100;

/**
 * Nota mínima para aprobar. Espeja `Classroom::PASSING_SCORE` de la API: es el
 * valor por defecto de `courses.passing_score`; un curso o cohorte puede definir
 * el suyo, y esa nota la resuelve el cierre de acta, no este formulario.
 */
export const DEFAULT_PASSING_SCORE = 13;

const round2 = (value: number): number => Math.round(value * 100) / 100;

/** Suma de pesos ya asignados, sin arrastrar errores de coma flotante. */
export const sumWeights = (weights: (number | string | null | undefined)[]) =>
  round2(weights.reduce<number>((acc, w) => acc + (Number(w) || 0), 0));

/** Lo que falta para llegar a 100; nunca negativo. */
export const remainingWeight = (assigned: number): number =>
  Math.max(0, round2(TARGET_WEIGHT - assigned));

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

/** ¿Aprueba con esa nota? Sin nota no se deduce nada. */
export const isApprovedScore = (
  score: number | null | undefined,
  passingScore = DEFAULT_PASSING_SCORE,
): boolean => score !== null && score !== undefined && score >= passingScore;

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

export type OfferPhase =
  "upcoming" | "open" | "closed" | "running" | "finished";

export const OFFER_PHASE_LABEL: Record<OfferPhase, string> = {
  upcoming: "Próxima",
  open: "Matrícula abierta",
  closed: "Matrícula cerrada",
  running: "En curso",
  finished: "Finalizada",
};

const day = (value?: string | null) => (value ? dayjs(value) : null);

/**
 * Estado calculado de un programa a partir de sus fechas.
 *
 * Clases terminadas → finalizada; clases en marcha → en curso; antes de
 * empezar, depende de la ventana de matrícula (abierta / cerrada / próxima).
 */
export const offerPhase = (
  offer: {
    enrollmentStartDate?: string | null;
    enrollmentEndDate?: string | null;
    courseStarts?: (string | null | undefined)[];
    courseEnds?: (string | null | undefined)[];
  },
  today: dayjs.Dayjs = dayjs(),
): OfferPhase => {
  const starts = (offer.courseStarts ?? []).map(day).filter((d) => !!d);
  const ends = (offer.courseEnds ?? []).map(day).filter((d) => !!d);
  const firstStart = starts.length
    ? starts.reduce((a, b) => (b!.isBefore(a!) ? b : a))
    : null;
  const lastEnd = ends.length
    ? ends.reduce((a, b) => (b!.isAfter(a!) ? b : a))
    : null;

  if (lastEnd && today.isAfter(lastEnd, "day")) return "finished";
  if (firstStart && !today.isBefore(firstStart, "day")) return "running";

  const enrollStart = day(offer.enrollmentStartDate);
  const enrollEnd = day(offer.enrollmentEndDate);
  if (enrollStart && today.isBefore(enrollStart, "day")) return "upcoming";
  if (enrollEnd && today.isAfter(enrollEnd, "day")) return "closed";
  return "open";
};
