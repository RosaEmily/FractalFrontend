/** Entrada de `POST offers/offers/actions/plan-dates`. */
export interface OfferPlanBodyDTO {
  class_start: string | null;
  sequential: boolean;
  days_before: number;
  courses: {
    name: string | null;
    duration_value: number | null;
    duration_unit: "weeks" | "months";
    /** Conserva las fechas enviadas (el plan solo calcula el resumen). */
    keep_dates: boolean;
    start_date: string | null;
    end_date: string | null;
    schedules: {
      day_of_week: string;
      start_time: string;
      end_time: string;
      duration_min: number | null;
    }[];
  }[];
}

export interface OfferPlanCourseSummaryDTO {
  classes: number;
  weekly_minutes: number;
  weeks: number | null;
  left_pct: number;
  width_pct: number;
  warnings: string[];
  conflict: boolean;
}

export interface OfferPlanDTO {
  courses: { start_date: string | null; end_date: string | null }[];
  enrollment: {
    start: string;
    end: string;
    start_date: string;
    end_date: string;
  } | null;
  summary: {
    total_classes: number;
    weekly_hours: number | null;
    weeks: number | null;
    days: number | null;
    first_class: string | null;
    last_class: string | null;
    courses: OfferPlanCourseSummaryDTO[];
  };
}

/** Sesiones sugeridas de un horario (`GET …/actions/sessions/{offer}/suggested`). */
export interface SuggestedSessionsDTO {
  schedule_id: number;
  dates: string[];
  missing: string[];
  fits_range: boolean;
}

/** Sesiones del programa por curso (`GET …/actions/sessions/{offer}/overview`). */
export interface SessionsOverviewDTO {
  offer_course_id: number;
  total: number;
  done: number;
  sessions: {
    id: number;
    name: string | null;
    session_date: string;
    start_time: string | null;
    end_time: string | null;
    starts_at?: string | null;
    ends_at?: string | null;
    topic: string | null;
    status: number;
    done: boolean;
  }[];
}
