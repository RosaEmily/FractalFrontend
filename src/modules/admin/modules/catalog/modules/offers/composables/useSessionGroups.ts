import { computed, type Ref } from "vue";

import type { SuggestedSessions } from "../models/offer-plan.model";

import {
  courseRangeText,
  disabledDaysFor,
  rangeLimitsOf,
  scheduleLabelOf,
  type ScheduleInfo,
  type SessionRow,
} from "../utils/sessions-schedule";

/**
 * La pantalla se arma CURSO → HORARIO → sesiones.
 *
 * Los horarios de un mismo curso se agrupan bajo una sola cabecera: son el
 * cronograma de ese curso, no bloques independientes.
 */
export function useSessionGroups(
  rows: Ref<SessionRow[]>,
  schedules: Ref<ScheduleInfo[]>,
  missingDatesFor: (schedule: ScheduleInfo) => string[],
  suggested: Ref<Record<number, SuggestedSessions>>,
) {
  const groups = computed(() => {
    const byCourse = new Map<string, ScheduleInfo[]>();

    for (const schedule of schedules.value) {
      const found = byCourse.get(schedule.courseKey);

      if (found) found.push(schedule);
      else byCourse.set(schedule.courseKey, [schedule]);
    }

    return [...byCourse.entries()].map(([key, own]) => {
      const blocks = own.map((schedule) => ({
        schedule,
        label: scheduleLabelOf(schedule),
        rows: rows.value
          .filter((r) => r.scheduleId === schedule.scheduleId)
          .sort((a, b) => a.sessionDate.localeCompare(b.sessionDate)),
        limits: rangeLimitsOf(schedule),
        disabledDays: disabledDaysFor(schedule),
        missing: missingDatesFor(schedule).length,
        // El día del horario ni siquiera existe dentro del rango del curso.
        outOfRange: suggested.value[schedule.scheduleId]?.fitsRange === false,
      }));

      return {
        key,
        name: own[0]?.courseName ?? "—",
        range: own[0] ? courseRangeText(own[0]) : "sin fechas",
        schedules: own,
        blocks,
        total: blocks.reduce((t, b) => t + b.rows.length, 0),
        missing: blocks.reduce((t, b) => t + b.missing, 0),
      };
    });
  });

  /** Sesiones que faltan en TODO el programa: habilita el botón de la cabecera. */
  const missingTotal = computed(() =>
    groups.value.reduce((t, g) => t + g.missing, 0),
  );

  return { groups, missingTotal };
}
