import dayjs from "dayjs";

import type { OfferCourseItem } from "../models/offer.model";
import { DAY_OF_WEEK_OPTIONS } from "../constants/offer.constant";

export interface SessionRow {
  /** Clave de fila estable: `scheduleId:sessionDate` cambia al editar la fecha. */
  key: string;
  scheduleId: number;
  courseName: string;
  sessionDate: string;
  startTime: string | null;
  endTime: string | null;
  name: string;
  topic: string;
  meetLink: string;
  /** Ya está en la base: se actualiza en vez de crearse. */
  existing: boolean;
  /**
   * Ciclo de la clase, no activo/inactivo. `1` es dictada.
   *
   * Solo informativo: el servidor deja `status` fuera del upsert justamente
   * para no devolver a "pendiente" una clase que el docente ya dictó.
   */
  status: number | null;
}

/** Un horario semanal del curso: de él cuelgan las sesiones. */
export interface ScheduleInfo {
  scheduleId: number;
  courseKey: string;
  courseName: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  meetLink: string;
  /** Rango del CURSO (`YYYY-MM-DD`): una clase no puede caer fuera de él. */
  courseStart: string | null;
  courseEnd: string | null;
}

/** Bloque de un horario ya calculado para pintarlo. */
export interface ScheduleBlockView {
  schedule: ScheduleInfo;
  label: string;
  rows: SessionRow[];
  limits: { min: Date | undefined; max: Date | undefined };
  disabledDays: number[];
  missing: number;
  outOfRange: boolean;
}

/** Nombre del día en español; si llega uno desconocido, se muestra tal cual. */
export const dayLabel = (value: string): string =>
  DAY_OF_WEEK_OPTIONS.find((d) => d.value === value)?.label ?? value;

/** "Lunes 19:00–21:00" para la cabecera del horario. */
export const scheduleLabelOf = (schedule: ScheduleInfo): string =>
  `${dayLabel(schedule.dayOfWeek)} ${(schedule.startTime ?? "").slice(0, 5)}–${(schedule.endTime ?? "").slice(0, 5)}`;

/**
 * Índice de `DAY_OF_WEEK_OPTIONS` (0 = lunes) al de `Date.getDay()`
 * (0 = domingo), que es el que espera `disabledDays` de PrimeVue.
 */
export const primeDayOf = (dayOfWeek: string): number | null => {
  const index = DAY_OF_WEEK_OPTIONS.findIndex((d) => d.value === dayOfWeek);

  return index < 0 ? null : (index + 1) % 7;
};

export const collectSchedules = (courses: OfferCourseItem[]): ScheduleInfo[] => {
  const out: ScheduleInfo[] = [];

  courses.forEach((course, index) => {
    for (const schedule of course.schedules ?? []) {
      if (!schedule.id) continue;

      out.push({
        scheduleId: schedule.id,
        // El id del `offer_course` agrupa; el índice cubre al curso sin id
        // (el detalle siempre lo trae, pero el modelo lo declara opcional).
        courseKey: String(course.id ?? `idx-${index}`),
        courseName: course.name,
        dayOfWeek: schedule.dayOfWeek,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        meetLink: course.meetLink ?? "",
        courseStart: course.startDate,
        courseEnd: course.endDate,
      });
    }
  });

  return out;
};

/**
 * TODAS las fechas que le tocan a un horario: cada semana de su día dentro del
 * rango del curso.
 *
 * Es lo que permite rellenar el cronograma de golpe en vez de agregar sesión
 * por sesión. Sin rango del curso no hay serie posible: se devuelve vacío y el
 * aviso de la tarjeta explica por qué.
 */
export const allDatesFor = (schedule: ScheduleInfo): string[] => {
  const day = primeDayOf(schedule.dayOfWeek);

  if (day === null || !schedule.courseStart || !schedule.courseEnd) return [];

  const start = dayjs(schedule.courseStart, "YYYY-MM-DD");
  const end = dayjs(schedule.courseEnd, "YYYY-MM-DD");

  let cursor = start.add((day - start.day() + 7) % 7, "day");
  const out: string[] = [];

  // Un curso de un año son ~52 fechas; el tope solo evita un bucle infinito si
  // las fechas llegaran corruptas.
  while (!cursor.isAfter(end, "day") && out.length < 520) {
    out.push(cursor.format("YYYY-MM-DD"));
    cursor = cursor.add(7, "day");
  }

  return out;
};

/**
 * ¿El día del horario llega a caer alguna vez dentro del rango del curso?
 *
 * Son dos problemas distintos y el usuario necesita distinguirlos: "ya usaste
 * todas las fechas" se resuelve borrando una sesión, pero "el lunes no existe
 * en un curso de martes a miércoles" se resuelve corrigiendo el curso. Decir
 * "no quedan fechas libres" en el segundo caso manda a buscar donde no es.
 */
export const dayFitsInRange = (schedule: ScheduleInfo): boolean =>
  allDatesFor(schedule).length > 0;

/**
 * Rango del curso para la cabecera: es lo que explica por qué el calendario
 * bloquea el resto de fechas.
 */
export const courseRangeText = (schedule: ScheduleInfo): string => {
  if (!schedule.courseStart || !schedule.courseEnd) return "sin fechas";

  const fmt = (v: string) => dayjs(v, "YYYY-MM-DD").format("DD/MM/YYYY");

  return `${fmt(schedule.courseStart)}–${fmt(schedule.courseEnd)}`;
};

/** Límite del calendario: el rango del curso, o libre si el curso no lo define. */
export const rangeLimitsOf = (schedule: ScheduleInfo) => ({
  min: schedule.courseStart
    ? dayjs(schedule.courseStart, "YYYY-MM-DD").toDate()
    : undefined,
  max: schedule.courseEnd
    ? dayjs(schedule.courseEnd, "YYYY-MM-DD").toDate()
    : undefined,
});

/**
 * Días de la semana BLOQUEADOS para un horario: todos menos el suyo.
 *
 * Un horario es "Lunes 18:00–20:00": una sesión suya que caiga un miércoles no
 * tiene horario que la respalde.
 */
export const disabledDaysFor = (schedule: ScheduleInfo): number[] => {
  const day = primeDayOf(schedule.dayOfWeek);

  // Día desconocido: no se bloquea nada antes que bloquear la semana entera.
  if (day === null) return [];

  return [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== day);
};
