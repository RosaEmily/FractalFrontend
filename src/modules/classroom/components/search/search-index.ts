import type { RouteLocationRaw } from "vue-router";
import {
  mdiBookOpenPageVariantOutline,
  mdiCalendarBlankOutline,
  mdiCertificateOutline,
  mdiChartBoxOutline,
  mdiSourceBranch,
  mdiAccountOutline,
} from "@mdi/js";
import { groupByOffer } from "../../services/student.service";
import type { StudentCourse } from "../../models/classroom.model";
import type {
  GradebookDTO,
  TeacherCourseDTO,
  TeacherSessionDTO,
} from "../../dto/teacher.dto";
import type { QuotaDTO } from "../../dto/coordinator.dto";
import { formatDate } from "../../utils/format";
import { PROGRESS_LABEL } from "../../constants/labels";

export interface SearchItem {
  group: string;
  label: string;
  meta: string;
  icon: string;
  to: RouteLocationRaw;
}

export type SearchResults = [string, SearchItem[]][];

/** Índice del docente: sus cursos de cohorte y sus clases. */
export const buildTeacherIndex = (
  teacherCourses: TeacherCourseDTO[],
  teacherSessions: TeacherSessionDTO[],
  teacherGradebooks: { course: string; data: GradebookDTO }[],
): SearchItem[] => {
  const items: SearchItem[] = [];

  teacherCourses.forEach((course) =>
    items.push({
      group: "Mis cursos",
      label: course.course_name,
      meta: `${course.offer_name} · ${course.students_count} alumnos`,
      icon: mdiBookOpenPageVariantOutline,
      to: {
        name: "classroom-teacher-grading",
        query: { course: String(course.id) },
      },
    }),
  );

  teacherSessions.forEach((session) =>
    items.push({
      group: "Clases",
      label: session.topic ?? session.name ?? "Sesión",
      meta: `${session.course_name} · ${formatDate(session.session_date, true)}`,
      icon: mdiCalendarBlankOutline,
      to: {
        name: "classroom-teacher-sessions",
        query: { session: String(session.id) },
      },
    }),
  );

  /*
   * El DNI va en `meta`, así que se busca por nombre O por documento — es como
   * el docente identifica a un alumno cuando el nombre se repite.
   *
   * ⚠️ Un alumno en dos cursos sale dos veces, y está bien: el destino es la
   * grilla de notas de UN curso, así que son dos resultados distintos.
   */
  teacherGradebooks.forEach(({ course, data }) => {
    data.students.forEach((student) =>
      items.push({
        group: "Alumnos",
        label: student.full_name,
        meta: `DNI ${student.document_number} · ${course}`,
        icon: mdiAccountOutline,
        to: { name: "classroom-teacher-grading" },
      }),
    );

    data.evaluations.forEach((evaluation) =>
      items.push({
        group: "Evaluaciones",
        label: evaluation.name,
        meta: `${course} · peso ${evaluation.weight}%`,
        icon: mdiChartBoxOutline,
        to: { name: "classroom-teacher-evaluations" },
      }),
    );
  });

  return items;
};

export const buildStudentIndex = (courses: StudentCourse[]): SearchItem[] => {
  const items: SearchItem[] = [];

  groupByOffer(courses)
    .filter((g) => g.offerType === "learning_path")
    .forEach((path) =>
      items.push({
        group: "Líneas de carrera",
        label: path.offerName,
        meta: `${path.done} de ${path.total} cursos`,
        icon: mdiSourceBranch,
        to: { name: "classroom-path", params: { offerId: path.offerId } },
      }),
    );

  courses.forEach((course) => {
    items.push({
      group: "Mis cursos",
      label: course.courseName,
      meta: `${course.offerName} · ${PROGRESS_LABEL[course.progressStatus] ?? ""}`,
      icon: mdiBookOpenPageVariantOutline,
      to: { name: "classroom-course", params: { id: course.id } },
    });

    course.sessions.forEach((session) =>
      items.push({
        group: "Clases",
        label: session.topic ?? session.name ?? "Sesión",
        meta: `${course.courseName} · ${formatDate(session.date, true)}`,
        icon: mdiCalendarBlankOutline,
        to: { name: "classroom-session", params: { sessionId: session.id } },
      }),
    );

    course.evaluations.forEach((evaluation) =>
      items.push({
        group: "Evaluaciones",
        label: evaluation.name,
        meta: `${course.courseName} · peso ${evaluation.weight}%`,
        icon: mdiChartBoxOutline,
        to: { name: "classroom-course", params: { id: course.id } },
      }),
    );

    if (course.certificate) {
      items.push({
        group: "Certificados",
        label: course.certificate.code,
        meta: `${course.courseName} · ${formatDate(course.certificate.issuedDate, true)}`,
        icon: mdiCertificateOutline,
        to: { name: "classroom-certificates" },
      });
    }
  });

  return items;
};

/**
 * Índice de coordinación: las cohortes abiertas, que es lo único indexable que
 * su API expone hoy (el resto son agregados). Buscar programas o docentes
 * exigiría endpoints nuevos.
 */
export const buildCoordinatorIndex = (cohorts: QuotaDTO[]): SearchItem[] =>
  cohorts.map((cohort) => ({
    group: "Grupos",
    label: cohort.name,
    meta: [
      cohort.prefix,
      `${cohort.enrolled} de ${cohort.max || "—"} matriculados`,
    ]
      .filter(Boolean)
      .join(" · "),
    icon: mdiSourceBranch,
    to: { name: "classroom-coordinator-cohorts" },
  }));

/** Sin tildes ni mayúsculas: buscar "practica" debe encontrar "Práctica". */
export const normalize = (value: string) =>
  value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export const searchIndex = (
  index: SearchItem[],
  query: string,
): SearchResults => {
  const term = normalize(query.trim());
  // Con una sola letra casi todo coincide: el listado no ayudaría.
  if (term.length < 2) return [];

  /*
   * ⚠️ El GRUPO también entra en la búsqueda, como el diseño
   * (`label + ' ' + meta + ' ' + group`, notify.jsx:162). Sin él, escribir
   * "clases" o "evaluaciones" —el nombre de la sección que el propio panel
   * muestra como encabezado— no encontraba NADA.
   */
  const matched = index
    .filter((item) =>
      normalize(`${item.label} ${item.meta} ${item.group}`).includes(term),
    )
    .slice(0, 12);

  const groups = new Map<string, SearchItem[]>();
  matched.forEach((item) =>
    groups.set(item.group, [...(groups.get(item.group) ?? []), item]),
  );

  return [...groups.entries()];
};
