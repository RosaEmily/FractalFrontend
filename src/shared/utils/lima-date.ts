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
