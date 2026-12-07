import type {
  OfferCourseItem,
  OfferSchedule,
} from "../models/offer.model";

/**
 * Ayudas de formulario de Programas (texto, formato y enlace inicio/duración/fin
 * de un horario). Calendario, solapes y reglas de negocio NO van acá: los
 * calcula y valida la API (`OfferPlanner`, `OfferGuard`).
 */

/*
 * Palabras que no aportan a una sigla: "Modelado y Gestión BIM" debe dar MGB,
 * no MYGB.
 */
const STOP_WORDS = new Set([
  "de",
  "del",
  "la",
  "las",
  "el",
  "los",
  "y",
  "e",
  "en",
  "para",
  "con",
  "a",
  "al",
  "por",
  "un",
  "una",
]);

/**
 * Prefijo sugerido: siglas del nombre + año + semestre del inicio de clases
 * (`MGB-2026-2`).
 *
 * El diseño lo llama "código corto interno", así que se buscan siglas y no un
 * slug del nombre completo. Año y semestre distinguen dos cohortes del mismo
 * programa (2026-I y 2026-II). Se ignora el sufijo "· Cohorte …" del nombre:
 * esas siglas ya las da el año-semestre.
 */
export const suggestPrefix = (
  name: string | null,
  startDate?: string | null,
): string => {
  const base = baseName(name);
  if (!base) return "";

  const initials = base
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[\s\-_/]+/)
    .filter((word) => word && !STOP_WORDS.has(word.toLowerCase()))
    // Un token que ya es una sigla ("BIM", "CAD") se conserva entero.
    .map((word) =>
      word === word.toUpperCase() && word.length <= 4 ? word : word.charAt(0),
    )
    .join("")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, 8);

  if (!initials) return "";

  // Sin fecha todavía se usa hoy; al elegir el inicio de clases se recalcula.
  const date = parseDay(startDate) ?? new Date();

  return `${initials}-${date.getFullYear()}-${semesterOf(date)}`;
};

/** Nombre sin el sufijo de cohorte: "Revit · Cohorte 2026-II" → "Revit". */
export const baseName = (name: string | null | undefined): string =>
  (name ?? "").split(" · Cohorte ")[0]!.trim();

/** 1 = enero–junio, 2 = julio–diciembre. */
const semesterOf = (date: Date): 1 | 2 => (date.getMonth() < 6 ? 1 : 2);

/** Etiqueta de cohorte del nombre: "2026-I" / "2026-II". */
export const cohortLabel = (startDate?: string | null): string => {
  const date = parseDay(startDate) ?? new Date();
  return `${date.getFullYear()}-${semesterOf(date) === 1 ? "I" : "II"}`;
};

/** "Modelado BIM" + inicio → "Modelado BIM · Cohorte 2026-II". */
export const programName = (
  name: string | null | undefined,
  startDate?: string | null,
): string => {
  const base = baseName(name);
  return base ? `${base} · Cohorte ${cohortLabel(startDate)}` : "";
};

/** Fila vacía de horario. */
export const emptySchedule = (): OfferSchedule => ({
  dayOfWeek: "",
  startTime: "",
  endTime: "",
});

/** Fila de curso lista para completar docente, fechas y horario. */
export const buildCourseItem = (
  courseId: number | null,
  name: string,
): OfferCourseItem => ({
  courseId,
  name,
  teacherId: null,
  startDate: null,
  endDate: null,
  meetLink: null,
  schedules: [emptySchedule()],
});

/** `getDay()` de JS → `monday`…`sunday`. */
const WEEKDAY_KEYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/**
 * Curso del ALTA con valores por defecto: 4 semanas y un
 * horario de 19:00 a 21:00 el mismo día de la semana del inicio de clases
 * (martes si todavía no hay inicio). Todo editable; es para no partir vacío.
 */
export const buildCohortCourse = (
  courseId: number | null,
  name: string,
  classStart?: string | null,
): OfferCourseItem => {
  const start = parseDay(classStart);
  return {
    ...buildCourseItem(courseId, name),
    durationValue: 4,
    durationUnit: "weeks",
    schedules: [
      {
        dayOfWeek: start ? WEEKDAY_KEYS[start.getDay()]! : "tuesday",
        startTime: "19:00:00",
        endTime: "21:00:00",
        durationMin: 120,
      },
    ],
  };
};

/** Horario nuevo: el siguiente día libre, 19:00, con la duración del primero. */
export const newScheduleFor = (schedules: OfferSchedule[]): OfferSchedule => {
  const duration = (schedules[0] && scheduleDuration(schedules[0])) || 60;
  const used = new Set(schedules.map((s) => s.dayOfWeek));
  const day =
    ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].find(
      (d) => !used.has(d),
    ) ?? "monday";
  return {
    dayOfWeek: day,
    startTime: "19:00:00",
    endTime: fromMinutes(Math.min(19 * 60 + duration, 23 * 60 + 59)),
    durationMin: duration,
  };
};

/**
 * Une un día (`YYYY-MM-DD…`) con una hora (`HH:mm:ss`) en el formato que espera
 * la API. Devuelve null si no hay día: media fecha no sirve.
 */
export const withTime = (
  day: string | null | undefined,
  time: string,
): string | null => (day ? `${day.slice(0, 10)} ${time}` : null);

/** Hora (`HH:mm:ss`) de una fecha guardada; el default si no la trae. */
export const timeOf = (
  value: string | null | undefined,
  fallback: string,
): string => {
  if (!value || typeof value !== "string") return fallback;
  const time = value.slice(11, 19);
  return /^\d{2}:\d{2}:\d{2}$/.test(time) ? time : fallback;
};

/** Día (`YYYY-MM-DD`) de una fecha guardada, para armar el rango del picker. */
export const dayOf = (value: string | null | undefined): string | null =>
  value && typeof value === "string" ? value.slice(0, 10) : null;

// ─── Fechas (días locales `YYYY-MM-DD`, sin zona horaria) ──────────────────

/** `YYYY-MM-DD` o `DD/MM/YYYY` → `Date` a medianoche local. */
export const parseDay = (value?: string | null): Date | null => {
  if (!value || typeof value !== "string") return null;
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  const dmy = value.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmy) return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
  return null;
};

/** "03 nov 2026". */
export const dayLabel = (day: string | null | undefined): string => {
  const date = parseDay(day);
  return date
    ? new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", year: "numeric" })
        .format(date)
        .replace(/\./g, "")
    : "—";
};

// ─── Horas: inicio, duración y fin enlazados ───────────────────────────────

/** Duraciones rápidas del horario, en minutos. */
export const DURATION_PRESETS = [30, 45, 60, 90, 120, 180];

const MINUTES_IN_DAY = 24 * 60;

export const toMinutes = (time?: string | null): number | null => {
  const match = (time ?? "").match(/^(\d{2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

export const fromMinutes = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}:00`;

/** "1 h 30", "45 min", "2 h". */
export const formatDuration = (minutes: number | null | undefined): string => {
  if (!minutes || minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
};

/** Duración vigente: la elegida o, si no, la que da fin − inicio (al editar). */
export const scheduleDuration = (schedule: OfferSchedule): number | null => {
  if (schedule.durationMin) return schedule.durationMin;
  const start = toMinutes(schedule.startTime);
  const end = toMinutes(schedule.endTime);
  return start !== null && end !== null && end > start ? end - start : null;
};

/*
 * El INICIO es el ancla:
 * - cambiar la duración mueve el fin;
 * - cambiar el fin recalcula la duración;
 * - cambiar el inicio conserva la duración y corre el fin.
 * Si inicio + duración pasa de medianoche, el fin queda vacío y la validación
 * lo explica: una clase no cruza al día siguiente.
 */
const applyEnd = (schedule: OfferSchedule) => {
  const start = toMinutes(schedule.startTime);
  const duration = schedule.durationMin;
  if (start === null || !duration) return;
  schedule.endTime = start + duration < MINUTES_IN_DAY ? fromMinutes(start + duration) : "";
};

export const setScheduleStart = (schedule: OfferSchedule, time: string) => {
  schedule.durationMin = scheduleDuration(schedule);
  schedule.startTime = time;
  applyEnd(schedule);
};

export const setScheduleDuration = (schedule: OfferSchedule, minutes: number | null) => {
  schedule.durationMin = minutes && minutes > 0 ? minutes : null;
  applyEnd(schedule);
};

export const setScheduleEnd = (schedule: OfferSchedule, time: string) => {
  schedule.endTime = time;
  const start = toMinutes(schedule.startTime);
  const end = toMinutes(time);
  schedule.durationMin = start !== null && end !== null && end > start ? end - start : null;
};

/** Copia del horario para otro día: el primero de la semana que el curso aún no usa. */
export const copyScheduleToNextDay = (
  schedules: OfferSchedule[],
  source: OfferSchedule,
): OfferSchedule => {
  const used = new Set(schedules.map((s) => s.dayOfWeek));
  const order = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const from = order.indexOf(source.dayOfWeek);
  const next =
    [...order.slice(from + 1), ...order.slice(0, Math.max(from, 0))].find((d) => !used.has(d)) ?? "";
  return {
    dayOfWeek: next,
    startTime: source.startTime,
    endTime: source.endTime,
    durationMin: scheduleDuration(source),
  };
};
