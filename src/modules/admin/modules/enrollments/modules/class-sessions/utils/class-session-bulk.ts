import type { ClassSessionBulkSkippedDTO } from "../dto/class-session.dto";
import { viewerSchedule } from "@/shared/utils/viewer-time";
import {
  nextSessionDate,
  nextSessionName,
} from "@/shared/utils/catalog-ux";
import { DAY_OF_WEEK_OPTIONS } from "@/modules/admin/modules/catalog/modules/offers/constants/offer.constant";
import type { OfferCourseItem } from "@/modules/admin/modules/catalog/modules/offers/models/offer.model";
import { classSessionSchema, nextDateForDay } from "./class-session-form";

export interface BulkRow {
  scheduleId: number;
  courseName: string;
  /** Texto del horario, solo informativo. */
  scheduleLabel: string;
  sessionDate: string;
  startTime: string | null;
  endTime: string | null;
  name: string;
  topic: string;
  meetLink: string;
  /** Fechas de las clases que el horario ya tiene guardadas. */
  existingDates: (string | null)[];
}

export type ExistingBySchedule = Map<
  number,
  { names: string[]; dates: (string | null)[] }
>;

/** Nombre del día en español; si llega uno desconocido, se muestra tal cual. */
const dayLabel = (value: string): string =>
  DAY_OF_WEEK_OPTIONS.find((d) => d.value === value)?.label ?? value;

/**
 * Una clase cuelga del HORARIO, no del curso: un curso con dos horarios
 * (lunes y miércoles) genera una tarjeta por cada uno. Se omiten los horarios
 * que ya están en pantalla o que el usuario quitó a mano.
 */
export const buildBulkRows = (
  items: OfferCourseItem[],
  existing: ExistingBySchedule,
  skip: (scheduleId: number) => boolean,
): BulkRow[] => {
  const rows: BulkRow[] = [];
  for (const item of items) {
    for (const schedule of item.schedules ?? []) {
      const scheduleId = schedule.id;
      if (!scheduleId || skip(scheduleId)) continue;

      const prev = existing.get(scheduleId);
      const view = viewerSchedule(schedule);
      rows.push({
        scheduleId,
        courseName: item.name,
        // El día va TRADUCIDO: `schedules.day_of_week` guarda la clave en
        // inglés (`monday`) y en pantalla salía así.
        scheduleLabel: `${dayLabel(view.day)} ${view.startTime}–${view.endTime}`,
        sessionDate: nextSessionDate(
          prev?.dates ?? [],
          nextDateForDay(schedule.dayOfWeek),
        ),
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        name: nextSessionName(prev?.names ?? []),
        topic: "",
        meetLink: item.meetLink ?? "",
        existingDates: prev?.dates ?? [],
      });
    }
  }
  return rows;
};

/**
 * Valida cada fila con el mismo esquema del alta individual. Devuelve un texto
 * por fila inválida ("Curso (horario): primer error"), vacío si todas pasan.
 */
export const validateBulkRows = (rows: BulkRow[]): string[] =>
  rows.flatMap((r) => {
    const result = classSessionSchema.safeParse({
      schedule_id: r.scheduleId,
      session_date: r.sessionDate,
      start_time: r.startTime,
      end_time: r.endTime,
      name: r.name,
      topic: r.topic,
      meet_link: r.meetLink || null,
    });
    if (result.success) return [];
    const issue = result.error.issues[0]?.message ?? "Datos inválidos";
    return [`${r.courseName} (${r.scheduleLabel}): ${issue}`];
  });

/** Explica las filas que el servidor omitió, separadas por motivo. */
export function describeSkipped(skipped: ClassSessionBulkSkippedDTO[]): string {
  const existing = skipped.filter((s) => s.reason === "already_exists").length;
  const repeated = skipped.length - existing;
  return [
    repeated ? `${repeated} repetida(s) en el formulario (mismo horario y fecha).` : "",
    existing === 1 ? "1 ya existe, no tienes permiso para actualizarla." : "",
    existing > 1 ? `${existing} ya existen, no tienes permiso para actualizarlas.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}
