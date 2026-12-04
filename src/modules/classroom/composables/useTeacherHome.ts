import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { safeRequest } from "@/shared/utils/request";
import teacherService from "../services/teacher.service";
import type { TeacherCourseDTO, TeacherSessionDTO } from "../dto/teacher.dto";
import { formatDate, toDay, weekdayLabel } from "../utils/format";

export interface TeacherPendingItem {
  label: string;
  /** Segunda línea: POR QUÉ es un pendiente. Sin ella el aviso no acciona. */
  detail: string;
  tone: string;
  to: string;
  course?: number;
}

export function useTeacherHome() {
  const router = useRouter();

  const courses = ref<TeacherCourseDTO[]>([]);
  const sessions = ref<TeacherSessionDTO[]>([]);
  const loading = ref(true);

  const today = new Date().toISOString().slice(0, 10);

  const activeCourses = computed(() =>
    courses.value.filter((c) => c.state === "in_progress"),
  );

  const students = computed(() =>
    courses.value.reduce((total, c) => total + c.students_count, 0),
  );

  /** El curso al que pertenece una sesión: de ahí salen el grupo y los alumnos. */
  const courseOf = (offerCourseId: number | null) =>
    courses.value.find((c) => c.id === offerCourseId) ?? null;

  /** Cohortes distintas en las que dicta: el diseño lo resume como "N grupos". */
  const groupCount = computed(
    () => new Set(courses.value.map((c) => c.offer_id)).size,
  );

  /**
   * Próximas clases sin dictar, desde hoy. Las de fecha pasada que siguen
   * pendientes no son "próximas": ya salen en Pendientes como "sin marcar".
   */
  const upcoming = computed(() => {
    const today = new Date().toLocaleDateString("en-CA");
    return sessions.value
      .filter((s) => s.status === 0 && s.session_date.slice(0, 10) >= today)
      .sort((a, b) => a.session_date.localeCompare(b.session_date))
      .slice(0, 5);
  });

  const nextSession = computed(() => upcoming.value[0] ?? null);

  /** El curso de la próxima clase: de ahí salen el grupo y el nº de alumnos. */
  const nextCourse = computed(() =>
    courses.value.find((c) => c.id === nextSession.value?.offer_course_id),
  );

  /**
   * "HOY" / "MAÑANA" / el día de la semana, como el diseño.
   *
   * Una fecha suelta obliga a calcular mentalmente cuánto falta; la etiqueta lo
   * dice, que es lo único que importa de un vistazo.
   */
  const nextLabel = computed(() => {
    const date = nextSession.value?.session_date;

    if (!date) return "";

    const day = toDay(date);

    if (day === today) return "HOY";

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (day === tomorrow.toISOString().slice(0, 10)) return "MAÑANA";

    return weekdayLabel(date).toUpperCase();
  });

  /**
   * Pendientes reales, derivados de lo que devuelve la API. Cada uno lleva a la
   * pantalla donde se resuelve.
   */
  const pending = computed(() => {
    const items: TeacherPendingItem[] = [];

    /*
     * Las notas sin registrar van PRIMERAS: son las que bloquean el cierre del
     * acta y las que el alumno está esperando ver.
     */
    const missingGrades = courses.value.filter(
      (c) => c.sessions_done > 0 && Number(c.weight_total) > 0,
    );
    if (missingGrades.length) {
      const first = missingGrades[0];
      items.push({
        label: "Notas por registrar",
        detail: `${first?.course_name} ya tiene clases dictadas y evaluaciones definidas`,
        tone: "warning",
        to: "classroom-teacher-grading",
        course: first?.id,
      });
    }

    courses.value
      .filter((c) => !c.weights_ok)
      .forEach((c) =>
        items.push({
          label: `Los pesos de ${c.course_name} suman ${Number(c.weight_total)}%`,
          detail: "Corrige el cuadro para poder cerrar el acta",
          tone: "danger",
          to: "classroom-teacher-evaluations",
          course: c.id,
        }),
      );

    // Curso terminado cuya acta sigue abierta: el alumno no recibe certificado.
    courses.value
      .filter((c) => c.state === "completed")
      .forEach((c) =>
        items.push({
          label: `Acta de ${c.course_name} sin cerrar`,
          detail: `El curso terminó el ${formatDate(c.end_date, true)}`,
          tone: "warning",
          to: "classroom-teacher-finals",
          course: c.id,
        }),
      );

    // Clase pasada que el docente nunca cerró: bloquea el cierre del acta.
    const unmarked = sessions.value.filter(
      (s) => s.status === 0 && toDay(s.session_date) < today,
    );
    if (unmarked.length) {
      const first = unmarked[0];
      items.push({
        label: `${first?.name ?? "Una sesión"} sin marcar`,
        detail: `Se dictó el ${formatDate(first?.session_date ?? null)} y sigue como pendiente`,
        tone: "warning",
        to: "classroom-teacher-sessions",
        course: first?.offer_course_id,
      });
    }

    courses.value
      .filter((c) => !c.sessions_total)
      .forEach((c) =>
        items.push({
          label: `${c.course_name} no tiene clases generadas`,
          detail: "Las genera coordinación académica desde el horario",
          tone: "warning",
          to: "classroom-teacher-courses",
        }),
      );

    return items;
  });

  /** Clases de los próximos 7 días: el stat "Clases esta semana" del diseño. */
  const weekSessions = computed(() => {
    const limit = new Date();
    limit.setDate(limit.getDate() + 7);
    const until = limit.toISOString().slice(0, 10);

    return sessions.value.filter(
      (s) => toDay(s.session_date) >= today && toDay(s.session_date) <= until,
    );
  });

  /** Días de la semana en que dicta, abreviados: "mié, jue y sáb". */
  const weekDaysLabel = computed(() => {
    const days = [
      ...new Set(
        weekSessions.value.map((s) => weekdayLabel(s.session_date).slice(0, 3)),
      ),
    ];

    if (!days.length) return "";
    if (days.length === 1) return days[0] as string;

    return `${days.slice(0, -1).join(", ")} y ${days[days.length - 1]}`;
  });

  /**
   * Asistencia promedio de todos los cursos que dicta.
   *
   * ⚠️ Se promedia sobre las MARCAS crudas (asistencias / total), no sobre los
   * porcentajes de cada curso: promediar porcentajes le da el mismo peso a un
   * curso de 3 alumnos que a uno de 30.
   *
   * `—` mientras no haya ninguna marca: 0% diría que no fue nadie, que es
   * distinto de "aún no se pasó lista".
   */
  const attendancePercent = computed(() => {
    const attended = courses.value.reduce(
      (a, c) => a + (c.attendance_attended ?? 0),
      0,
    );
    const total = courses.value.reduce(
      (a, c) => a + (c.attendance_total ?? 0),
      0,
    );

    return total ? `${Math.round((attended * 100) / total)}%` : "—";
  });

  const goToNext = () => {
    if (!nextSession.value) return;
    router.push({
      name: "classroom-teacher-sessions",
      query: { course: nextSession.value.offer_course_id },
    });
  };

  onMounted(async () => {
    const { data: list } = await safeRequest(() => teacherService.courses());
    courses.value = list ?? [];

    // Las sesiones se piden por curso: el endpoint sin filtro trae todas las
    // suyas, que ya es lo que necesita el resumen.
    const { data: allSessions } = await safeRequest(
      () => teacherService.sessions(),
      { showAlert: false },
    );
    sessions.value = allSessions ?? [];

    loading.value = false;
  });

  return {
    courses,
    loading,
    today,
    activeCourses,
    students,
    courseOf,
    groupCount,
    upcoming,
    nextSession,
    nextCourse,
    nextLabel,
    pending,
    weekSessions,
    weekDaysLabel,
    attendancePercent,
    goToNext,
  };
}
