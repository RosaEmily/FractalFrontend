export interface OfferPlanCourse {
  classes: number;
  weeklyMinutes: number;
  weeks: number | null;
  leftPct: number;
  widthPct: number;
  warnings: string[];
  conflict: boolean;
}

/** Calendario calculado por la API: el front solo lo pinta. */
export interface OfferPlan {
  /** Fechas por curso, en el orden enviado. */
  dates: { startDate: string | null; endDate: string | null }[];
  enrollment: {
    start: string;
    end: string;
    startDate: string;
    endDate: string;
  } | null;
  totalClasses: number;
  weeklyHours: number | null;
  weeks: number | null;
  days: number | null;
  firstClass: string | null;
  lastClass: string | null;
  courses: OfferPlanCourse[];
}

export interface SuggestedSessions {
  scheduleId: number;
  dates: string[];
  missing: string[];
  fitsRange: boolean;
}

export interface SessionsOverviewGroup {
  offerCourseId: number;
  total: number;
  done: number;
  sessions: {
    id: number;
    name: string;
    sessionDate: string;
    startTime: string;
    endTime: string;
    topic: string;
    done: boolean;
  }[];
}
