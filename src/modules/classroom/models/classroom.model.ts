/**
 * Modelos del aula: lo que consumen las pantallas.
 *
 * Diferencias con el DTO, todas resueltas en el adapter:
 *  - los decimales llegan como string desde MySQL y acá ya son `number`
 *  - se agregan etiquetas de presentación (estado, asistencia, horario)
 *  - cálculos y decisiones (nota mínima, aprobado, avance) NO se hacen acá:
 *    llegan resueltos desde la API
 */

export interface Schedule {
  id: number;
  dayOfWeek: string;
  dayLabel: string;
  startTime: string | null;
  endTime: string | null;
}

export interface Session {
  id: number;
  scheduleId: number | null;
  enrollmentCourseId: number | null;
  date: string;
  startTime: string | null;
  endTime: string | null;
  /** Instantes UTC, para saber si la clase está en curso. */
  startsAt?: string | null;
  endsAt?: string | null;
  name: string | null;
  topic: string | null;
  meetLink: string | null;
  isDone: boolean;
  /** 0 ausente · 1 presente · 2 tardanza. Null = sin marcar. */
  attended: number | null;
  attendedLabel: string | null;
  attendedTone: string | null;
  /** Momento en que el docente registró la marca. */
  attendedAt: string | null;
  courseName: string | null;
  offerName: string | null;
}

export interface Evaluation {
  id: number;
  name: string;
  weight: number;
  maxScore: number;
  typeName: string | null;
  score: number | null;
  feedback: string | null;
  evaluatedAt: string | null;
  contribution: number | null;
  /** Lo resuelve la API contra la nota mínima del curso. */
  passed: boolean | null;
  /** Solo en `latestGrades` del resumen. */
  courseName: string | null;
}

export interface FinalGrade {
  score: number | null;
  approved: boolean;
  calculatedAt: string | null;
}

export interface CertificateRef {
  id: number;
  code: string;
  issuedDate: string | null;
  templateName: string | null;
}

export interface Material {
  id: number;
  classSessionId: number;
  name: string;
  url: string;
  type: string;
  typeLabel: string;
  size: number | null;
  sizeLabel: string;
  visibleFrom: string | null;
  isVisible: boolean;
  uploaderName: string | null;
  sessionName: string | null;
  sessionDate: string | null;
}

export interface StudentCourse {
  /** `enrollment_course_id` */
  id: number;
  offerCourseId: number;
  enrollmentId: number;
  progressStatus: string;
  state: string;
  stateLabel: string;
  stateTone: string;

  courseId: number;
  courseName: string;
  courseDescription: string | null;
  courseImage: string | null;

  offerId: number;
  offerName: string;
  offerPrefix: string | null;
  offerType: string;
  learningPathId: number | null;

  teacherName: string | null;
  teacherSpecialty: string | null;

  startDate: string | null;
  endDate: string | null;
  meetLink: string | null;
  schedules: Schedule[];
  scheduleText: string;

  sessionsTotal: number;
  sessionsDone: number;
  sessionsPercent: number;

  weightTotal: number;
  evaluatedWeight: number;
  weightPercent: number;
  accumulated: number;
  equivalentScore: number | null;
  weightsOk: boolean;
  /** Nota mínima efectiva, resuelta por la API (cohorte → curso). */
  passingScore: number;

  /** Clases con marca del alumno. */
  attendanceMarked: number;
  attendancePercent: number | null;
  attendancePresent: number;
  attendanceLate: number;
  attendanceAbsent: number;

  finalGrade: FinalGrade | null;
  certificate: CertificateRef | null;
  nextSession: Session | null;

  sessions: Session[];
  evaluations: Evaluation[];
  materials: Material[];
}

export interface StudentCertificate {
  id: number;
  enrollmentCourseId: number;
  code: string;
  issuedDate: string | null;
  templateName: string | null;
  courseName: string;
  offerName: string;
  offerPrefix: string | null;
}

export interface StudentSummary {
  attendance: {
    present: number;
    late: number;
    absent: number;
    marked: number;
    percent: number | null;
  };
  average: number | null;
  inProgress: number;
  certificates: number;
  approved: number;
  pendingCertificates: number;
  nextSession: Session | null;
  currentGrade: {
    courseName: string;
    equivalentScore: number | null;
    evaluatedWeight: number;
  } | null;
  latestGrades: Evaluation[];
}

export interface StudentCoursesOverview {
  items: StudentCourse[];
  summary: StudentSummary;
  counts: { all: number; active: number; closed: number };
}

/** Línea de carrera con su avance ya calculado por la API. */
export interface LearningPath {
  offerId: number;
  offerName: string;
  offerPrefix: string | null;
  offerType: string;
  courses: StudentCourse[];
  total: number;
  done: number;
  percent: number;
  completed: boolean;
  current: { id: number; courseName: string } | null;
  average: number | null;
  certificates: number;
}

export interface EnrollmentDetail {
  enrollmentId: number;
  items: StudentCourse[];
  summary: {
    courses: number;
    completed: number;
    offers: {
      offerId: number;
      name: string;
      prefix: string | null;
      count: number;
    }[];
  };
  payment?: {
    operationNumber: string | null;
    methodName: string | null;
    paidAt: string | null;
    total: number;
    currency: string;
  } | null;
  lines?: {
    name: string | null;
    type: "course" | "learning_path";
    price: number;
    imageUrl: string | null;
  }[];
  totals?: {
    total: number;
    base: number;
    igv: number;
    igvRate: number;
    currency: string | null;
  };
}

export interface StudentAgenda {
  items: Session[];
  byDay: Record<string, Session[]>;
  upcomingByMonth: { month: string; sessions: Session[] }[];
}

export interface StudentSessionDetail {
  session: Session;
  course: { id: number; courseName: string; teacherName: string | null } | null;
  neighbors: Session[];
}

export interface PendingCertificate {
  enrollmentCourseId: number;
  courseName: string;
  offerName: string;
  offerPrefix: string | null;
  finalScore: number | null;
}

export interface StudentCertificates {
  items: StudentCertificate[];
  summary: {
    average: number | null;
    approved: number;
    pendingCertificates: number;
    pending: PendingCertificate[];
  };
}
