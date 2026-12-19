import { ref } from "vue";
import { FilterMatchMode } from "@primevue/core";
import { safeRequest } from "@/shared/utils/request";
import courseService from "../../courses/services/course.service";
import teacherService from "../../teachers/services/teacher.service";
import learningPathService from "../../learning-paths/services/learning-path.service";
import currencyService from "../../currencies/services/currency.service";
import type { Course } from "../../courses/models/course.model";
import type { Currency } from "../../currencies/models/currency.model";
import type { LearningPath } from "../../learning-paths/models/learning-path.model";
import type { Teacher } from "../../teachers/models/teacher.model";

const activeOnly = {
  filters: { status: { value: 1, matchMode: FilterMatchMode.EQUALS } },
};

/**
 * Catálogos que consultan el alta y la edición de programas (cursos, docentes,
 * líneas y monedas) y el símbolo de moneda del resumen.
 */
export function useOfferLookups() {
  const courses = ref<Course[]>([]);
  const teachers = ref<Teacher[]>([]);
  const learningPaths = ref<LearningPath[]>([]);
  const currencies = ref<Currency[]>([]);
  const loadingLookups = ref(false);

  /** `withCourses`: pide los cursos; `allPaths`: líneas sin filtrar por estado. */
  const load = async (options: { withCourses: boolean; allPaths: boolean }) => {
    loadingLookups.value = true;
    const [coursesResp, teachersResp, pathsResp, currenciesResp] = await Promise.all([
      options.withCourses
        ? safeRequest(() => courseService.all(activeOnly), { showAlert: false })
        : null,
      safeRequest(() => teacherService.all(activeOnly), { showAlert: false }),
      safeRequest(() => learningPathService.all(options.allPaths ? undefined : activeOnly), {
        showAlert: false,
      }),
      safeRequest(() => currencyService.all(activeOnly), { showAlert: false }),
    ]);
    loadingLookups.value = false;
    if (coursesResp?.status) courses.value = coursesResp.data ?? [];
    if (teachersResp.status) teachers.value = teachersResp.data ?? [];
    if (pathsResp.status) learningPaths.value = pathsResp.data ?? [];
    if (currenciesResp.status) currencies.value = (currenciesResp.data ?? []) as Currency[];
  };

  const currencySymbol = (currencyId: unknown) => {
    const currency = currencies.value.find((c) => c.id === Number(currencyId));
    return currency?.symbol || currency?.code || "";
  };

  return { courses, teachers, learningPaths, currencies, loadingLookups, load, currencySymbol };
}
