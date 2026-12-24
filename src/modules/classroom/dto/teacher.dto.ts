/** Contratos crudos del docente. Espejo fiel de la API: snake_case y decimales string. */

export interface TeacherCourseDTO {
  /** `offer_courses.id` — el curso dictado en una cohorte concreta. */
  id: number;
  start_date: string | null;
  end_date: string | null;
  meet_link: string | null;
  course_id: number;
  course_name: string;
  offer_id: number;
  offer_name: string;
  offer_prefix: string | null;
  offer_type: string;
  students_count: number;
  sessions_total: number;
  sessions_done: number;
  sessions_percent: number;
  weight_total: string | number;
  weights_ok: boolean;
  /** `not_started | in_progress | completed | overdue`, derivado en el backend. */
  state: string;
  /**
   * Asistencia del curso sobre las clases YA DICTADAS, 0-100.
   *
   * `null` cuando todavía no hay ninguna marca: 0% diría que no fue nadie, que
   * es distinto de "aún no se pasó lista".
   */
  attendance_percent: number | null;
  /** Numerador y denominador crudos, para promediar entre cursos sin sesgo. */
  attendance_attended: number;
  attendance_total: number;
  /** Celdas alumno × evaluación sin nota (para la insignia y los pendientes). */
  pending_scores: number;
  acta_closed: boolean;
  /** El curso aún no admite acta; `acta_blocked_reason` es el motivo literal. */
  acta_blocked: boolean;
  acta_blocked_reason: string | null;
  has_sessions: boolean;
  /** Qué chip de meta pinta la tarjeta: `no_sessions | not_started | completed | students`. */
  meta_kind: string;
  /** `course` si todas las clases pendientes usan el enlace del curso; si no, `session`. */
  meet_link_scope: "course" | "session";
  /** Solo en `groups[]`: el curso destacado del grupo. */
  is_featured?: boolean;
}

/** Un pendiente del docente; los datos para su texto dependen del `type`. */
export interface TeacherPendingDTO {
  /** `grades_missing | weights_off | acta_open | session_unmarked | no_sessions` */
  type: string;
  tone: string;
  /** Nombre de la ruta del aula donde se resuelve. */
  to: string;
  course: number;
  course_name: string | null;
  value?: number;
  date?: string | null;
  name?: string | null;
}

export interface TeacherCoursesSummaryDTO {
  courses: number;
  active_courses: number;
  students: number;
  groups: number;
  /** Null sin marcas: 0% diría que no fue nadie. */
  attendance_percent: number | null;
  /** Notas por registrar en cursos en marcha: la insignia del menú. */
  pending_scores: number;
  pending: TeacherPendingDTO[];
}

export interface TeacherCourseGroupDTO {
  offer_id: number;
  name: string;
  prefix: string;
  courses: TeacherCourseDTO[];
}

export interface TeacherCoursesDTO {
  items: TeacherCourseDTO[];
  summary: TeacherCoursesSummaryDTO;
  /** Solo con `?group=offer`. */
  groups?: TeacherCourseGroupDTO[];
}

export interface TeacherSessionDTO {
  id: number;
  schedule_id: number | null;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  /** Día de Lima, cuando `session_date` se convirtió a la zona de quien mira. */
  lima_date?: string;
  name: string | null;
  topic: string | null;
  meet_link: string | null;
  status: number;
  offer_course_id: number;
  course_name: string;
  offer_name: string;
  offer_prefix: string | null;
  /** Cuántos alumnos ya tienen marca en esta clase. */
  marked_count: number;
  /** `closed | partial | pending`. */
  attendance_state: string;
  students_count: number | null;
  is_today: boolean;
  /** `HOY`, `MAÑANA` o el día de la semana en mayúsculas. */
  label: string;
  /** `closed | today | pending`: una dictada conserva su estado. */
  list_state: "closed" | "today" | "pending";
}

export interface TeacherSessionsSummaryDTO {
  /** Hoy en Lima, `Y-m-d`. */
  today: string;
  total: number;
  done: number;
  next: TeacherSessionDTO | null;
  upcoming: TeacherSessionDTO[];
  week_count: number;
  /** Días de la semana (abreviados) con clases en los próximos 7 días. */
  week_days: string[];
  week_starts_at?: string[];
}

export interface TeacherSessionsDTO {
  items: TeacherSessionDTO[];
  summary: TeacherSessionsSummaryDTO;
}

export interface RosterStudentDTO {
  enrollment_course_id: number;
  /** DNI enmascarado ("****5678"): el completo no llega al docente. */
  document_masked: string | null;
  first_name: string;
  last_name: string;
  full_name: string;
  photo_url: string | null;
  career: string | null;
  attendance_id: number | null;
  attended: number | null;
  attended_name: string | null;
  attended_at: string | null;
  /** Con desfase horario; ausente en una API anterior. */
  attended_at_iso?: string | null;
  /** Minutos de retraso si se marcó tardanza; null en otro caso. */
  late_minutes: number | null;
}

export interface RosterDTO {
  class_session_id: number;
  students: RosterStudentDTO[];
  summary: { present: number; late: number; absent: number };
  /** Alumnos con asistencia ya registrada. */
  marked_count: number;
}

export interface CourseEvaluationDTO {
  id: number;
  name: string;
  weight: string | number;
  max_score: string | number;
  evaluation_type_id: number | null;
  evaluation_type_name: string | null;
  /** Cuántas notas ya tiene: con al menos una, la evaluación queda bloqueada. */
  graded_count: number;
}

/** Respuesta del PATCH de nota aprobatoria: la vigente y de dónde sale. */
/** Respuesta de "Un enlace para todo el curso": cuántas clases pendientes cambiaron. */
export interface CourseMeetLinkDTO {
  meet_link: string | null;
  updated_sessions: number;
  meet_link_scope: "course" | "session";
  /** Sesiones del curso ya refrescadas. */
  sessions: TeacherSessionDTO[];
}

export interface SessionMeetLinkDTO {
  class_session_id: number;
  meet_link: string | null;
  /** La sesión ya refrescada, o null si ya no se encuentra. */
  session: TeacherSessionDTO | null;
}

export interface PassingScoreDTO {
  passing_score: number | string | null;
  is_custom: boolean;
  /** Nota que aplica si el grupo no define la suya (la del curso). */
  inherited_passing_score?: number | string | null;
}

/** Fila del catálogo `evaluation_types`, para el selector del cuadro. */
export interface EvaluationTypeDTO {
  id: number;
  name: string;
}

export interface EvaluationsDTO {
  evaluations: CourseEvaluationDTO[];
  totals: {
    weight_total: number;
    weights_ok: boolean;
    /** Suma exigida y tolerancia vigentes (`Classroom::weightsSumOk`). */
    weight_target: number;
    weight_tolerance: number;
  };
  /** Nota aprobatoria VIGENTE del grupo (propia o heredada del curso). */
  passing_score?: number | string | null;
  /** `true` si la fija el grupo; `false` si viene del curso. */
  is_custom?: boolean;
  inherited_passing_score?: number | string | null;
}

export interface GradebookScoreDTO {
  course_evaluation_id: number;
  student_evaluation_id: number | null;
  score: number | null;
  feedback: string | null;
  evaluated_at: string | null;
  weight: number;
}

export interface GradebookStudentDTO {
  enrollment_course_id: number;
  document_masked: string | null;
  full_name: string;
  scores: GradebookScoreDTO[];
  accumulated: number;
  evaluated_weight: number;
}

export interface GradebookDTO {
  evaluations: CourseEvaluationDTO[];
  students: GradebookStudentDTO[];
  totals: { weight_total: number; weights_ok: boolean; students: number };
  /** Mínima vigente del grupo: por debajo, la nota se pinta en rojo. */
  passing_score?: number | string | null;
}

export interface FinalsStudentDTO {
  enrollment_course_id: number;
  document_masked: string | null;
  first_name: string;
  last_name: string;
  full_name: string;
  final_grade_id: number | null;
  final_score: string | number | null;
  approved: boolean | null;
  calculated_at: string | null;
  closed_by: number | null;
  closed_at: string | null;
  certificate_id: number | null;
  certificate_code: string | null;
  /**
   * Nota ponderada acumulada ANTES del cierre: es contra lo que se contrasta la
   * nota final. MySQL la serializa como string.
   */
  accumulated: string | number | null;
  /**
   * Asistencia sobre las clases YA DICTADAS, 0-100. `null` cuando el curso
   * todavía no dictó ninguna: 0% diría que el alumno faltó a todas.
   */
  attendance_percent: number | null;
}

export interface FinalsDTO {
  students: FinalsStudentDTO[];
  closed_at: string | null;
  is_closed: boolean;
  /** Lo que falta para poder cerrar el acta. Lo valida el backend, no la vista. */
  requirements: {
    has_evaluations: boolean;
    has_students: boolean;
    weights_ok: boolean;
    all_graded: boolean;
    all_sessions_done: boolean;
    missing_scores: number;
    pending_sessions: number;
  };
  can_close: boolean;
  /** Frase con lo que falta para cerrar; null si puede cerrarse o ya se cerró. */
  blocking_reason: string | null;
  blockers: { code: string; text: string }[];
  totals: {
    students: number;
    with_grade: number;
    approved: number;
    passing_score: number;
    /** Promedio de las notas finales ya calculadas; null si ninguna. */
    average: number | null;
    weight_total: number;
  };
}

/** Respuesta de `teacher/search`: coincidencias en los cursos del docente. */
export interface TeacherSearchSessionDTO {
  id: number;
  offer_course_id: number;
  name: string | null;
  topic: string | null;
  course_name: string;
  offer_name: string;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface TeacherSearchDTO {
  courses: {
    id: number;
    course_name: string;
    offer_name: string;
    students_count: number;
  }[];
  sessions: TeacherSearchSessionDTO[];
  students: {
    enrollment_course_id: number;
    offer_course_id: number;
    full_name: string;
    document_masked: string | null;
    course_name: string;
    offer_name: string;
  }[];
  evaluations: {
    id: number;
    offer_course_id: number;
    name: string;
    weight: string | number;
    course_name: string;
    offer_name: string;
  }[];
}
