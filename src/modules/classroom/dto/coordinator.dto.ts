/**
 * Contratos de coordinación.
 *
 * No hay endpoints propios: coordinación consume `dashboard` y `reports`, que
 * ya agregan sobre todas las cohortes. Estos tipos son los de esos endpoints.
 */

export interface AttentionItemDTO {
  /** Identifica el aviso; el front lo mapea a una ruta destino. */
  key: string;
  severity: string;
  title: string;
  detail: string;
  count: number;
}

export interface QuotaDTO {
  id: number;
  name: string;
  prefix: string | null;
  enrolled: number;
  min: number;
  max: number;
  closes_at: string | null;
  /** `over_max | below_min | ok`, derivado en el backend. */
  state: string;
  /** % de ocupación sobre el máximo (tope 100), ya calculado. */
  percent: number;
  /** Posición de la marca del mínimo en la barra, ya calculada. */
  min_percent: number;
}

export interface StatsDTO {
  /** Alumnos distintos con matrícula pagada y vigente. */
  active_students: number;
  /** Por moneda, nunca sumado: `transactions.currency` es texto libre. */
  revenue: {
    current: { currency: string; total: number }[];
    previous: { currency: string; total: number }[];
    delta: { currency: string; percent: number | null }[];
  };
  enrollments: { current: number; previous: number };
  offers: { active: number; closing_soon: number };
  /** `rate` es null sin notas, no 0: un 0% se leería como "todos desaprobaron". */
  approval: { total: number; approved: number; rate: number | null };
}

export interface ClassTodayDTO {
  id: number;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  topic: string | null;
  name: string | null;
  meet_link: string | null;
  status: number;
  course_name: string;
  offer_name: string;
  offer_prefix: string | null;
  teacher_first_name: string | null;
  teacher_last_name: string | null;
  state: string;
}

/** Curso de cohorte a cargo de un docente (`dashboard/teachers-load`). */
export interface TeacherLoadCourseDTO {
  offer_course_id: number;
  course: string;
  offer: string;
  prefix: string | null;
  students: number;
  sessions_week: number;
}

/** Carga de un docente, ya agrupada y ordenada por la API. */
export interface TeacherLoadDTO {
  teacher_id: string;
  name: string;
  courses_count: number;
  courses: TeacherLoadCourseDTO[];
  students: number;
  sessions_week: number;
  /** null cuando aún no hay asistencia registrada. */
  attendance_percent: number | null;
}

/** Alumno aprobado que todavía no tiene certificado. */
export interface PendingCertificateStudentDTO {
  enrollment_course_id: number;
  student_name: string;
  document_number: string;
  final_score: number | null;
}

export interface PendingCertificateCourseDTO {
  offer_course_id: number;
  course_name: string;
  students: PendingCertificateStudentDTO[];
}

export interface PendingCertificateOfferDTO {
  offer_id: number;
  offer_name: string;
  courses: PendingCertificateCourseDTO[];
}

export interface PendingCertificatesDTO {
  offers: PendingCertificateOfferDTO[];
  templates: { id: number; name: string }[];
  total: number;
}

export interface IssueCertificatesBodyDTO {
  items: {
    certificate_template_id: number;
    issued_date: string | null;
    enrollment_course_ids: number[];
  }[];
}

export interface IssueCertificatesResultDTO {
  issued: number;
  skipped: { enrollment_course_id: number; reason: string }[];
  codes: string[];
  /** Ids de lo recién emitido, para ofrecer su descarga. */
  ids: number[];
}
