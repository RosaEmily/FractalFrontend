/**
 * Fecha de hoy (`YYYY-MM-DD`) en hora de Lima, que es la que decide "hoy" en el negocio.
 * `toISOString()` devuelve UTC y de noche (desde las 19:00 en Lima) ya marca el día siguiente.
 */
export const todayLima = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

/** Minutos transcurridos del día en hora de Lima (`19:30` → 1170). */
export const minutesLima = (now: Date = new Date()): number => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const pick = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return pick("hour") * 60 + pick("minute");
};
