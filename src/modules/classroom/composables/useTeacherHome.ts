import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ErrorCode } from "@/shared/constants/error-code";
import { safeRequest } from "@/shared/utils/request";
import teacherService from "../services/teacher.service";
import type {
  TeacherCoursesDTO,
  TeacherSessionsDTO,
} from "../dto/teacher.dto";
import { formatPercent } from "../utils/format";
import {
  describePending,
  joinWeekDays,
  type TeacherPendingItem,
} from "../utils/teacher-labels";
import { todayLima } from "@/shared/utils/lima-date";

export type { TeacherPendingItem };

/**
 * Inicio del docente. Todo lo derivado (resumen, pendientes, próximas clases,
 * rótulos HOY/MAÑANA, semana) llega calculado por la API; acá solo se lee.
 */
export function useTeacherHome() {
  const router = useRouter();

  const overview = ref<TeacherCoursesDTO | null>(null);
  const sessions = ref<TeacherSessionsDTO | null>(null);
  const loading = ref(true);
  const loadFailed = ref(false);

  const courses = computed(() => overview.value?.items ?? []);
  const summary = computed(() => overview.value?.summary ?? null);
  const sessionsSummary = computed(() => sessions.value?.summary ?? null);

  const today = computed(
    () => sessionsSummary.value?.today ?? todayLima(),
  );

  const activeCourses = computed(() => summary.value?.active_courses ?? 0);
  const students = computed(() => summary.value?.students ?? 0);
  const groupCount = computed(() => summary.value?.groups ?? 0);

  const upcoming = computed(() => sessionsSummary.value?.upcoming ?? []);
  const nextSession = computed(() => sessionsSummary.value?.next ?? null);
  const nextLabel = computed(() => nextSession.value?.label ?? "");

  const pending = computed<TeacherPendingItem[]>(() =>
    (summary.value?.pending ?? []).map(describePending),
  );

  const weekCount = computed(() => sessionsSummary.value?.week_count ?? 0);
  const weekDaysLabel = computed(() =>
    joinWeekDays(sessionsSummary.value?.week_days ?? []),
  );

  const attendancePercent = computed(() =>
    formatPercent(summary.value?.attendance_percent),
  );

  const goToNext = () => {
    if (!nextSession.value) return;
    router.push({
      name: "classroom-teacher-sessions",
      query: { course: nextSession.value.offer_course_id },
    });
  };

  const load = async () => {
    loading.value = true;
    loadFailed.value = false;
    const [coursesResp, sessionsResp] = await Promise.all([
      safeRequest(() => teacherService.coursesOverview(), { showAlert: false }),
      safeRequest(() => teacherService.sessions(), { showAlert: false }),
    ]);
    // Una petición cancelada por duplicada no es un fallo.
    loadFailed.value = [coursesResp, sessionsResp].some(
      (res) => res.error && res.error.code !== ErrorCode.REQUEST_CANCELLED,
    );
    overview.value = coursesResp.data;
    sessions.value = sessionsResp.data;

    loading.value = false;
  };

  onMounted(load);

  return {
    courses,
    loading,
    loadFailed,
    load,
    today,
    activeCourses,
    students,
    groupCount,
    upcoming,
    nextSession,
    nextLabel,
    pending,
    weekCount,
    weekDaysLabel,
    attendancePercent,
    goToNext,
  };
}
