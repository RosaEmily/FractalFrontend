import { viewerSlot } from "@/shared/utils/viewer-time";
import type {
  OfferPlanBodyDTO,
  OfferPlanDTO,
  SessionsOverviewDTO,
  SuggestedSessionsDTO,
} from "../dto/offer-plan.dto";
import type {
  OfferPlan,
  SessionsOverviewGroup,
  SuggestedSessions,
} from "../models/offer-plan.model";
import type { OfferCourseItem } from "../models/offer.model";

/** Los días llegan `YYYY-MM-DD`; con hora pegada el picker no los reconoce. */
const day = (value: string | null | undefined): string | null =>
  value ? value.slice(0, 10) : null;

export const OfferPlanAdapter = {
  one: (dto: OfferPlanDTO): OfferPlan => ({
    dates: dto.courses.map((c) => ({
      startDate: day(c.start_date),
      endDate: day(c.end_date),
    })),
    enrollment: dto.enrollment
      ? {
          start: dto.enrollment.start,
          end: dto.enrollment.end,
          startDate: dto.enrollment.start_date,
          endDate: dto.enrollment.end_date,
        }
      : null,
    totalClasses: dto.summary.total_classes,
    weeklyHours: dto.summary.weekly_hours,
    weeks: dto.summary.weeks,
    days: dto.summary.days,
    firstClass: dto.summary.first_class,
    lastClass: dto.summary.last_class,
    courses: dto.summary.courses.map((c) => ({
      classes: c.classes,
      weeklyMinutes: c.weekly_minutes,
      weeks: c.weeks,
      leftPct: c.left_pct,
      widthPct: c.width_pct,
      warnings: c.warnings,
      conflict: c.conflict,
    })),
  }),

  /**
   * Cuerpo del plan desde las filas del formulario. `keepDates` pide solo el
   * resumen de las fechas ya puestas; si no, la API las calcula en cascada.
   */
  body: (
    items: OfferCourseItem[],
    options: {
      classStart: string | null;
      sequential: boolean;
      daysBefore: number;
      keepDates: boolean;
    },
  ): OfferPlanBodyDTO => ({
    class_start: options.classStart,
    sequential: options.sequential,
    days_before: options.daysBefore,
    courses: items.map((item) => ({
      name: item.name || null,
      duration_value: item.durationValue ?? null,
      duration_unit: item.durationUnit ?? "weeks",
      keep_dates: options.keepDates,
      start_date: item.startDate,
      end_date: item.endDate,
      schedules: item.schedules.map((s) => ({
        day_of_week: s.dayOfWeek,
        start_time: s.startTime,
        end_time: s.endTime,
        duration_min: s.durationMin ?? null,
      })),
    })),
  }),

  suggested: (dtos: SuggestedSessionsDTO[]): SuggestedSessions[] =>
    dtos.map((d) => ({
      scheduleId: d.schedule_id,
      dates: d.dates,
      missing: d.missing,
      fitsRange: d.fits_range,
    })),

  overview: (dtos: SessionsOverviewDTO[]): SessionsOverviewGroup[] =>
    dtos.map((g) => ({
      offerCourseId: g.offer_course_id,
      total: g.total,
      done: g.done,
      sessions: g.sessions.map((s) => {
        // Listado de solo lectura: va en la zona de quien mira.
        const slot = viewerSlot(s.starts_at, s.ends_at, {
          date: s.session_date,
          startTime: s.start_time,
          endTime: s.end_time,
        });

        return {
          id: s.id,
          name: s.name ?? "",
          sessionDate: slot.date,
          startTime: slot.startTime ?? "",
          endTime: slot.endTime ?? "",
          topic: s.topic ?? "",
          done: s.done,
        };
      }),
    })),
};
