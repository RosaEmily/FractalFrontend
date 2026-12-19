import { ref } from "vue";
import { ErrorCode } from "@/shared/constants/error-code";
import { safeRequest } from "@/shared/utils/request";
import teacherService from "../services/teacher.service";
import type {
  TeacherCourseDTO,
  TeacherCourseGroupDTO,
} from "../dto/teacher.dto";

/**
 * Cursos del docente ya ordenados por urgencia y agrupados por cohorte por la
 * API (`?group=offer`): lo comparten las pantallas con selector de curso.
 */
export function useTeacherCourseGroups() {
  const courses = ref<TeacherCourseDTO[]>([]);
  const groups = ref<TeacherCourseGroupDTO[]>([]);

  /** La lista no se pudo traer: no es lo mismo que «sin cursos asignados». */
  const coursesFailed = ref(false);

  const loadCourses = async () => {
    coursesFailed.value = false;
    const { data, error } = await safeRequest(() =>
      teacherService.coursesOverview("offer"),
    );
    // Una petición cancelada por duplicada no es un fallo: llega por la otra.
    coursesFailed.value =
      !!error && error.code !== ErrorCode.REQUEST_CANCELLED;
    courses.value = data?.items ?? [];
    groups.value = data?.groups ?? [];
  };

  return { courses, groups, coursesFailed, loadCourses };
}
