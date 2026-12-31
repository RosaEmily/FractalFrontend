import type {
  AgendaDTO,
  EnrollmentDTO,
  EvaluationDTO,
  LatestGradeDTO,
  LearningPathDTO,
  MaterialDTO,
  ScheduleDTO,
  SessionDTO,
  StudentCertificateDTO,
  StudentCertificatesDTO,
  StudentCourseDTO,
  StudentCoursesDTO,
  StudentSessionDetailDTO,
} from "../dto/classroom.dto";
import type {
  EnrollmentDetail,
  Evaluation,
  LearningPath,
  Material,
  Schedule,
  Session,
  StudentAgenda,
  StudentCertificate,
  StudentCertificates,
  StudentCourse,
  StudentCoursesOverview,
  StudentSessionDetail,
} from "../models/classroom.model";
import {
  ATTENDANCE_LABEL,
  ATTENDANCE_TONE,
  COURSE_STATE_LABEL,
  COURSE_STATE_TONE,
  WEEKDAY_LABEL,
} from "../constants/labels";
import { formatBytes } from "../utils/format";
import {
  compareWeekly,
  viewerSlot,
  viewerWeekly,
} from "@/shared/utils/viewer-time";

/** MySQL serializa los decimales como string; el resto del front espera number. */
const toNumber = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

/** `18:00:00` → `18:00`. La hora con segundos no aporta nada en pantalla. */
const toShortTime = (value: string | null): string | null =>
  value ? value.slice(0, 5) : null;

const scheduleAdapter = (dto: ScheduleDTO): Schedule => {
  const slot = viewerWeekly(dto.starts_at, dto.ends_at, {
    day: dto.day_of_week,
    startTime: toShortTime(dto.start_time),
    endTime: toShortTime(dto.end_time),
  });

  return {
    id: dto.id,
    dayOfWeek: slot.day,
    dayLabel: WEEKDAY_LABEL[slot.day] ?? slot.day,
    startTime: slot.startTime,
    endTime: slot.endTime,
  };
};

const scheduleListAdapter = (dtos: ScheduleDTO[]): Schedule[] =>
  dtos
    .map(scheduleAdapter)
    .sort((a, b) =>
      compareWeekly(
        { ...a, day: a.dayOfWeek },
        { ...b, day: b.dayOfWeek },
      ),
    );

export const sessionAdapter = (dto: SessionDTO): Session => {
  const slot = viewerSlot(dto.starts_at, dto.ends_at, {
    date: dto.session_date,
    startTime: toShortTime(dto.start_time),
    endTime: toShortTime(dto.end_time),
  });

  return {
    id: dto.id,
    scheduleId: dto.schedule_id,
    enrollmentCourseId: dto.enrollment_course_id,
    date: slot.date,
    startTime: slot.startTime,
    endTime: slot.endTime,
    startsAt: dto.starts_at,
    endsAt: dto.ends_at,
    name: dto.name,
    topic: dto.topic,
    meetLink: dto.meet_link,
    isDone: dto.is_done,
    attended: dto.attended,
    attendedLabel:
      dto.attended === null ? null : (ATTENDANCE_LABEL[dto.attended] ?? null),
    attendedTone:
      dto.attended === null ? null : (ATTENDANCE_TONE[dto.attended] ?? null),
    attendedAt: dto.attended_at_iso ?? dto.attended_at,
    courseName: dto.course_name,
    offerName: dto.offer_name,
  };
};

/** `passed` y la nota mínima los resuelve la API: acá solo se normalizan tipos. */
const evaluationAdapter = (
  dto: EvaluationDTO | LatestGradeDTO,
): Evaluation => ({
  id: dto.id,
  name: dto.name,
  weight: toNumber(dto.weight) ?? 0,
  maxScore: toNumber(dto.max_score) ?? 20,
  typeName: dto.evaluation_type_name,
  score: toNumber(dto.score),
  feedback: dto.feedback,
  evaluatedAt: dto.evaluated_at_utc ?? dto.evaluated_at,
  contribution: toNumber(dto.contribution),
  passed: dto.passed,
  courseName: "course_name" in dto ? dto.course_name : null,
});

export const materialAdapter = (dto: MaterialDTO): Material => ({
  id: dto.id,
  classSessionId: dto.class_session_id,
  name: dto.name,
  url: dto.url,
  type: dto.type,
  typeLabel: dto.type_label,
  size: dto.size,
  sizeLabel: formatBytes(dto.size),
  visibleFrom: dto.visible_from_at ?? dto.visible_from,
  isVisible: dto.is_visible,
  uploaderName: dto.uploader_name,
  sessionName: dto.session_name ?? null,
  sessionDate: dto.session_date ?? null,
});

/** Texto del horario: "Lunes 18:00–20:00 · Miércoles 14:00–16:00". */
const scheduleText = (schedules: Schedule[]): string =>
  schedules
    .map((s) => `${s.dayLabel} ${s.startTime ?? "—"}–${s.endTime ?? "—"}`)
    .join(" · ");

export const studentCourseAdapter = {
  one: (dto: StudentCourseDTO): StudentCourse => {
    const schedules = scheduleListAdapter(dto.schedules ?? []);

    return {
      id: dto.id,
      offerCourseId: dto.offer_course_id,
      enrollmentId: dto.enrollment_id,
      progressStatus: dto.progress_status,
      state: dto.state,
      stateLabel: COURSE_STATE_LABEL[dto.state] ?? dto.state,
      stateTone: COURSE_STATE_TONE[dto.state] ?? "neutral",

      courseId: dto.course_id,
      courseName: dto.course_name,
      courseDescription: dto.course_description,
      courseImage: dto.course_image_url,

      offerId: dto.offer_id,
      offerName: dto.offer_name,
      offerPrefix: dto.offer_prefix,
      offerType: dto.offer_type,
      learningPathId: dto.learning_path_id,

      teacherName: dto.teacher_name,
      teacherSpecialty: dto.teacher_specialty,

      startDate: dto.start_date,
      endDate: dto.end_date,
      meetLink: dto.meet_link,
      schedules,
      scheduleText: scheduleText(schedules),

      sessionsTotal: dto.sessions_total,
      sessionsDone: dto.sessions_done,
      sessionsPercent: dto.sessions_percent,

      weightTotal: toNumber(dto.weight_total) ?? 0,
      evaluatedWeight: toNumber(dto.evaluated_weight) ?? 0,
      weightPercent: dto.weight_percent,
      accumulated: toNumber(dto.accumulated) ?? 0,
      equivalentScore: toNumber(dto.equivalent_score),
      weightsOk: dto.weights_ok,
      passingScore: dto.passing_score,

      attendanceMarked: dto.attendance_marked,
      attendancePercent: dto.attendance_percent,
      attendancePresent: dto.attendance_present,
      attendanceLate: dto.attendance_late,
      attendanceAbsent: dto.attendance_absent,

      finalGrade: dto.final_grade
        ? {
            score: toNumber(dto.final_grade.final_score),
            approved: dto.final_grade.approved,
            calculatedAt:
              dto.final_grade.calculated_at_utc ??
              dto.final_grade.calculated_at,
          }
        : null,

      certificate: dto.certificate
        ? {
            id: dto.certificate.id,
            code: dto.certificate.code,
            issuedDate: dto.certificate.issued_date,
            templateName: dto.certificate.template_name,
          }
        : null,

      nextSession: dto.next_session ? sessionAdapter(dto.next_session) : null,

      sessions: (dto.sessions ?? []).map(sessionAdapter),
      evaluations: (dto.evaluations ?? []).map(evaluationAdapter),
      materials: (dto.materials ?? []).map(materialAdapter),
    };
  },

  many: (dtos: StudentCourseDTO[]): StudentCourse[] =>
    dtos.map(studentCourseAdapter.one),
};

export const studentCertificateAdapter = {
  one: (dto: StudentCertificateDTO): StudentCertificate => ({
    id: dto.id,
    enrollmentCourseId: dto.enrollment_course_id,
    code: dto.code,
    issuedDate: dto.issued_date,
    templateName: dto.template_name,
    courseName: dto.course_name,
    offerName: dto.offer_name,
    offerPrefix: dto.offer_prefix,
  }),

  many: (dtos: StudentCertificateDTO[]): StudentCertificate[] =>
    dtos.map(studentCertificateAdapter.one),
};

export const studentCoursesAdapter = (
  dto: StudentCoursesDTO,
): StudentCoursesOverview => ({
  items: studentCourseAdapter.many(dto.items ?? []),
  counts: dto.counts,
  summary: {
    attendance: dto.summary.attendance,
    average: dto.summary.average,
    inProgress: dto.summary.in_progress,
    certificates: dto.summary.certificates,
    approved: dto.summary.approved,
    pendingCertificates: dto.summary.pending_certificates,
    nextSession: dto.summary.next_session
      ? sessionAdapter(dto.summary.next_session)
      : null,
    currentGrade: dto.summary.current_grade
      ? {
          courseName: dto.summary.current_grade.course_name,
          equivalentScore: toNumber(dto.summary.current_grade.equivalent_score),
          evaluatedWeight: dto.summary.current_grade.evaluated_weight,
        }
      : null,
    latestGrades: dto.summary.latest_grades.map(evaluationAdapter),
  },
});

export const learningPathAdapter = (dto: LearningPathDTO): LearningPath => ({
  offerId: dto.offer_id,
  offerName: dto.offer_name,
  offerPrefix: dto.offer_prefix,
  offerType: dto.offer_type,
  courses: studentCourseAdapter.many(dto.courses),
  total: dto.total,
  done: dto.done,
  percent: dto.percent,
  completed: dto.completed,
  current: dto.current
    ? { id: dto.current.id, courseName: dto.current.course_name }
    : null,
  average: dto.average,
  certificates: dto.certificates,
});

export const enrollmentAdapter = (dto: EnrollmentDTO): EnrollmentDetail => ({
  enrollmentId: dto.enrollment_id,
  items: studentCourseAdapter.many(dto.items),
  summary: {
    courses: dto.summary.courses,
    completed: dto.summary.completed,
    offers: dto.summary.offers.map((o) => ({
      offerId: o.offer_id,
      name: o.name,
      prefix: o.prefix,
      count: o.count,
    })),
  },
  payment: dto.payment
    ? {
        operationNumber: dto.payment.operation_number,
        methodName: dto.payment.method_name,
        paidAt: dto.payment.paid_at,
        total: dto.payment.total,
        currency: dto.payment.currency,
      }
    : null,
  lines: dto.lines?.map((l) => ({
    name: l.name,
    type: l.type,
    price: l.price,
    imageUrl: l.image_url,
  })),
  totals: dto.totals && {
    total: dto.totals.total,
    base: dto.totals.base,
    igv: dto.totals.igv,
    igvRate: dto.totals.igv_rate,
    currency: dto.totals.currency,
  },
});

/** La API agrupa por día de Lima: se reagrupa con el día de quien mira. */
const groupBy = (
  sessions: Session[],
  key: (session: Session) => string,
): [string, Session[]][] => {
  const groups = new Map<string, Session[]>();
  [...sessions]
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.startTime ?? "").localeCompare(b.startTime ?? ""),
    )
    .forEach((session) =>
      groups.set(key(session), [...(groups.get(key(session)) ?? []), session]),
    );

  return [...groups.entries()];
};

export const agendaAdapter = (dto: AgendaDTO): StudentAgenda => ({
  items: dto.items.map(sessionAdapter),
  byDay: Object.fromEntries(
    groupBy(
      Object.values(dto.by_day ?? {})
        .flat()
        .map(sessionAdapter),
      (session) => session.date,
    ),
  ),
  upcomingByMonth: groupBy(
    (dto.upcoming_by_month ?? [])
      .flatMap((group) => group.sessions)
      .map(sessionAdapter),
    (session) => session.date.slice(0, 7),
  ).map(([month, sessions]) => ({ month, sessions })),
});

export const sessionDetailAdapter = (
  dto: StudentSessionDetailDTO,
): StudentSessionDetail => ({
  session: sessionAdapter(dto.session),
  course: dto.course
    ? {
        id: dto.course.id,
        courseName: dto.course.course_name,
        teacherName: dto.course.teacher_name,
      }
    : null,
  neighbors: dto.neighbors.map(sessionAdapter),
});

export const studentCertificatesAdapter = (
  dto: StudentCertificatesDTO,
): StudentCertificates => ({
  items: studentCertificateAdapter.many(dto.items ?? []),
  summary: {
    average: dto.summary.average,
    approved: dto.summary.approved,
    pendingCertificates: dto.summary.pending_certificates,
    pending: dto.summary.pending.map((p) => ({
      enrollmentCourseId: p.enrollment_course_id,
      courseName: p.course_name,
      offerName: p.offer_name,
      offerPrefix: p.offer_prefix,
      finalScore: toNumber(p.final_score),
    })),
  },
});
