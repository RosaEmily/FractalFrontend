import { ref } from "vue";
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

  const loadCourses = async () => {
    const { data } = await safeRequest(() =>
      teacherService.coursesOverview("offer"),
    );
    courses.value = data?.items ?? [];
    groups.value = data?.groups ?? [];
  };

  return { courses, groups, loadCourses };
}
