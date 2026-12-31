/**
 * Contratos crudos del dominio `Classroom` de la API.
 *
 * Los nombres y tipos son los que devuelve el backend, tal cual: snake_case y
 * decimales como string (MySQL los serializa así). El adapter se encarga de
 * normalizarlos — acá no se corrige nada, para que el DTO siga siendo un
 * espejo fiel del endpoint.
 */

export interface ScheduleDTO {
  id: number;
  day_of_week: string;
  start_time: string | null;
  end_time: string | null;
  /** Instantes UTC de la próxima clase del horario. */
  starts_at?: string | null;
  ends_at?: string | null;
  enrollment_course_id: number;
  course_name: string;
}

export interface SessionDTO {
  id: number;
  schedule_id: number | null;
  enrollment_course_id: number | null;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  day_of_week: string | null;
  name: string | null;
  topic: string | null;
  meet_link: string | null;
  status: number;
  is_done: boolean;
  /** 0 ausente · 1 presente · 2 tardanza. Null = el docente no marcó. */
  attended: number | null;
  attended_name: string | null;
  attended_at: string | null;
  /** Con desfase horario; ausente en una API anterior. */
  attended_at_iso?: string | null;
  course_name: string | null;
  offer_name: string | null;
  offer_prefix: string | null;
}

export interface EvaluationDTO {
  id: number;
  student_evaluation_id: number | null;
  name: string;
  weight: number;
  max_score: number;
  evaluation_type_id: number | null;
  evaluation_type_name: string | null;
  score: number | null;
  feedback: string | null;
  evaluated_at: string | null;
  evaluated_at_utc?: string | null;
  /** Puntos sobre 20 que aporta: `score × weight / 100`. Lo calcula la API. */
  contribution: number | null;
  /** Contra la nota mínima del curso (cohorte → curso). Null sin nota. */
  passed: boolean | null;
}

export interface FinalGradeDTO {
  final_score: number | null;
  approved: boolean;
  calculated_at: string | null;
  calculated_at_utc?: string | null;
}

export interface CertificateRefDTO {
  id: number;
  code: string;
  issued_date: string | null;
  template_name: string | null;
}

export interface NotificationDTO {
  /** Cuerpo con `{when}`, para escribirlo en la hora de quien mira. */
  body_template?: string;
  starts_at?: string | null;
  ends_at?: string | null;
  closes_at_utc?: string | null;
  type: string;
  /** Tabla e id que dispararon el aviso: con eso se marca como leído. */
  entity_type: string;
  entity_id: number;
  /** Categoría legible del aviso (la arma el backend). */
  category: string | null;
  title: string;
  body: string | null;
  at: string | null;
  tone: string;
  read: boolean;
  /** A dónde lleva. `id` solo viene cuando la ruta lo necesita. */
  route: { name: string; id?: number };
}

export interface NotificationsDTO {
  items: NotificationDTO[];
  /** Total de avisos sin leer, aunque `items` venga filtrado con `?unread=1`. */
  unread: number;
}

export interface MaterialDTO {
  id: number;
  class_session_id: number;
  name: string;
  url: string;
  type: string;
  mime_type: string | null;
  size: number | null;
  /** Null = visible ya. Con fecha, solo a partir de ella. */
  visible_from: string | null;
  visible_from_at?: string | null;
  created_at: string;
  session_date?: string;
  session_name?: string | null;
  type_label: string;
  uploader_name: string | null;
  is_visible: boolean;
}

export interface StudentCourseDTO {
  /** `enrollment_courses.id`: la clave que exigen notas, asistencias y certificados. */
  id: number;
  progress_status: string;
  enrollment_id: number;
  offer_course_id: number;
  start_date: string | null;
  end_date: string | null;
  meet_link: string | null;
  teacher_name: string | null;
  teacher_specialty: string | null;
  course_id: number;
  course_name: string;
  course_description: string | null;
  course_image_url: string | null;
  /** Nota aprobatoria: la de la cohorte manda sobre la del curso. */
  offer_passing_score: string | null;
  course_passing_score: string | null;
  offer_id: number;
  offer_name: string;
  offer_prefix: string | null;
  offer_type: string;
  learning_path_id: number | null;
  schedules: ScheduleDTO[];
  sessions_total: number;
  sessions_done: number;
  sessions_percent: number;
  weight_total: number;
  evaluated_weight: number;
  weight_percent: number;
  accumulated: number;
  /** Nota proyectada sobre el peso ya evaluado. Null si nada calificado. */
  equivalent_score: number | null;
  weights_ok: boolean;
  /** Nota mínima efectiva, resuelta por la API: cohorte → curso → institucional. */
  passing_score: number;
  /** Clases con marca del alumno (presente + tarde + ausente). */
  attendance_marked: number;
  /** Null sin marcas: un 0% se leería como "faltó a todo". */
  attendance_percent: number | null;
  attendance_present: number;
  attendance_late: number;
  attendance_absent: number;
  final_grade: FinalGradeDTO | null;
  certificate: CertificateRefDTO | null;
  next_session: SessionDTO | null;
  state: string;
  /** Solo en el detalle. */
  sessions?: SessionDTO[];
  evaluations?: EvaluationDTO[];
  materials?: MaterialDTO[];
}

export interface StudentCertificateDTO {
  id: number;
  enrollment_course_id: number;
  code: string;
  issued_date: string | null;
  template_name: string | null;
  course_name: string;
  offer_name: string;
  offer_prefix: string | null;
}

/** Una nota puesta, con el curso al que pertenece (últimas notas del inicio). */
export interface LatestGradeDTO extends EvaluationDTO {
  course_name: string | null;
}

/** Resumen global del alumno: lo calcula la API, el inicio solo lo pinta. */
export interface StudentSummaryDTO {
  attendance: {
    present: number;
    late: number;
    absent: number;
    marked: number;
    /** Null sin marcas: 0% se leería como "faltó a todo". */
    percent: number | null;
  };
  /** Promedio de las notas finales; null si ningún curso tiene nota final. */
  average: number | null;
  in_progress: number;
  certificates: number;
  approved: number;
  pending_certificates: number;
  next_session: SessionDTO | null;
  /** Nota del curso de la próxima clase. */
  current_grade: {
    course_name: string;
    equivalent_score: number | null;
    evaluated_weight: number;
  } | null;
  latest_grades: LatestGradeDTO[];
}

export interface StudentCoursesDTO {
  items: StudentCourseDTO[];
  summary: StudentSummaryDTO;
  counts: { all: number; active: number; closed: number };
}

export interface LearningPathDTO {
  offer_id: number;
  offer_name: string;
  offer_prefix: string | null;
  offer_type: string;
  courses: StudentCourseDTO[];
  total: number;
  done: number;
  percent: number;
  completed: boolean;
  /** Primer curso en curso; null si la línea está cerrada o bloqueada. */
  current: { id: number; course_name: string } | null;
  average: number | null;
  certificates: number;
}

export interface EnrollmentDTO {
  enrollment_id: number;
  items: StudentCourseDTO[];
  summary: {
    courses: number;
    completed: number;
    offers: {
      offer_id: number;
      name: string;
      prefix: string | null;
      count: number;
    }[];
  };
  /** Constancia de la compra: pago, líneas e IGV calculados por la API. */
  payment?: {
    operation_number: string | null;
    method_name: string | null;
    /** UTC ISO con Z. */
    paid_at: string | null;
    total: number;
    currency: string;
  } | null;
  lines?: {
    name: string | null;
    type: "course" | "learning_path";
    price: number;
    image_url: string | null;
  }[];
  totals?: {
    total: number;
    base: number;
    igv: number;
    igv_rate: number;
    currency: string | null;
  };
}

export interface AgendaDTO {
  items: SessionDTO[];
  /** Fecha `Y-m-d` → clases de ese día. */
  by_day: Record<string, SessionDTO[]>;
  /** Clases sin dictar agrupadas por mes (`YYYY-MM`). */
  upcoming_by_month: { month: string; sessions: SessionDTO[] }[];
}

export interface StudentSessionDetailDTO {
  session: SessionDTO;
  course: {
    id: number;
    course_name: string;
    teacher_name: string | null;
  } | null;
  /** Clases vecinas del mismo curso (±2) para saltar entre ellas. */
  neighbors: SessionDTO[];
}

export interface PendingCertificateDTO {
  enrollment_course_id: number;
  course_name: string;
  offer_name: string;
  offer_prefix: string | null;
  final_score: number | null;
}

export interface StudentCertificatesDTO {
  items: StudentCertificateDTO[];
  summary: {
    average: number | null;
    approved: number;
    pending_certificates: number;
    /** Aprobados sin certificado emitido: la cola de emisión. */
    pending: PendingCertificateDTO[];
  };
}
