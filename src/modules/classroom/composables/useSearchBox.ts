import { computed, onScopeDispose, ref, watch } from "vue";
import { safeRequest } from "@/shared/utils/request";
import studentService from "../services/student.service";
import teacherService from "../services/teacher.service";
import coordinatorService from "../services/coordinator.service";
import { useClassroomRole } from "./useClassroomRole";
import type { LearningPath, StudentCourse } from "../models/classroom.model";
import type { TeacherCourseDTO, TeacherSearchDTO } from "../dto/teacher.dto";
import type { QuotaDTO } from "../dto/coordinator.dto";
import {
  buildCoordinatorIndex,
  buildStudentIndex,
  buildTeacherIndex,
  searchIndex,
  type SearchItem,
} from "../components/search/search-index";

/** Espera tras la última tecla antes de preguntar al servidor. */
const TEACHER_SEARCH_DELAY = 300;

export function useSearchBox(query: { value: string }) {
  const courses = ref<StudentCourse[]>([]);
  const paths = ref<LearningPath[]>([]);

  /*
   * El buscador existe para los TRES roles, con índices distintos: el diseño
   * define qué busca cada uno. El alumno busca en lo suyo; el docente en sus
   * cursos y clases; coordinación en programas, cohortes y docentes.
   */
  const { activeRole } = useClassroomRole();
  const isStudent = computed(() => activeRole.value === "STUDENT");
  const isTeacher = computed(() => activeRole.value === "TEACHER");

  /** Solo para las sugerencias: el docente busca en el servidor. */
  const teacherCourses = ref<TeacherCourseDTO[]>([]);
  const teacherFound = ref<TeacherSearchDTO | null>(null);
  const searching = ref(false);
  const searchFailed = ref(false);
  const cohorts = ref<QuotaDTO[]>([]);

  /** Mientras se arma el índice el panel no debe decir «Sin resultados». */
  const indexLoading = ref(false);
  /** Falló la carga base del índice: se ofrece reintentar. */
  const indexFailed = ref(false);

  /**
   * Alumno y coordinación arman el índice en el cliente: sus datos son pocos y
   * ya están cargados. El del docente sale de `teacher/search`, que evita pedir
   * un cuadro de notas por curso.
   */
  const teacherIndex = computed<SearchItem[]>(() =>
    teacherFound.value ? buildTeacherIndex(teacherFound.value) : [],
  );

  const studentIndex = computed<SearchItem[]>(() =>
    buildStudentIndex(courses.value, paths.value),
  );

  const coordinatorIndex = computed<SearchItem[]>(() =>
    buildCoordinatorIndex(cohorts.value),
  );

  /** Qué puede encontrar cada rol (diseño, notify.jsx:167). */
  const helpText = computed(() => {
    if (isTeacher.value) return "Cursos, alumnos, temas de clase y evaluaciones.";
    if (isStudent.value) {
      return "Cursos, líneas de carrera, temas de clase, evaluaciones, certificados y matrículas.";
    }

    return "Cohortes, docentes y alumnos.";
  });

  /** Cada rol busca cosas distintas: el placeholder lo dice. */
  const placeholder = computed(() => {
    if (isTeacher.value) return "Buscar curso o clase…";
    if (isStudent.value) return "Buscar curso, clase, evaluación…";
    return "Buscar cohorte…";
  });

  /** El índice del rol activo. */
  const index = computed<SearchItem[]>(() => {
    if (isTeacher.value) return teacherIndex.value;
    if (isStudent.value) return studentIndex.value;
    return coordinatorIndex.value;
  });

  /**
   * Atajos de ejemplo. El diseño los trae fijos ("Pedro Salas", "ductos"), pero
   * eso son datos del mockup: si se copian, un clic busca algo que no existe en
   * esta instalación. Salen del índice REAL, así que siempre dan resultado.
   */
  const suggestions = computed(() =>
    [
      ...new Set(
        isTeacher.value
          ? teacherCourses.value.map((course) => course.course_name)
          : index.value.map((item) => item.label),
      ),
    ]
      .filter((label) => label.length <= 28)
      .slice(0, 4),
  );

  const results = computed(() => searchIndex(index.value, query.value));

  const loadTeacher = async () => {
    const { data, error } = await safeRequest(() => teacherService.courses(), {
      showAlert: false,
    });
    // Sin sugerencias el buscador funciona igual: se reintenta al volver a abrirlo.
    if (error) loadedFor = null;
    teacherCourses.value = data ?? [];
  };

  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  let searchSeq = 0;

  const searchTeacher = async (term: string, mine: number) => {
    const { data, error } = await safeRequest(
      () => teacherService.search(term),
      { showAlert: false },
    );
    // Una respuesta vieja no pisa la de lo último escrito.
    if (mine !== searchSeq) return;
    searching.value = false;
    searchFailed.value = !!error || !data;
    teacherFound.value = data ?? null;
  };

  const scheduleSearch = (delay: number) => {
    clearTimeout(searchTimer);
    const mine = ++searchSeq;
    const term = query.value.trim().slice(0, 100);
    searchFailed.value = false;
    searching.value = isTeacher.value && term.length >= 2;

    if (!searching.value) {
      teacherFound.value = null;
      return;
    }
    searchTimer = setTimeout(() => void searchTeacher(term, mine), delay);
  };

  watch(
    () => query.value,
    () => scheduleSearch(TEACHER_SEARCH_DELAY),
  );
  onScopeDispose(() => {
    clearTimeout(searchTimer);
    searchSeq++;
  });

  /** Rol del que ya se armó (o se está armando) el índice. */
  let loadedFor: string | null = null;
  let indexSeq = 0;

  /** Arma el índice la primera vez que se usa el buscador, no al montar la página. */
  const ensureLoaded = async () => {
    // El buscador vive en el layout: al cambiar de rol hay que rearmar el índice.
    const role = isTeacher.value
      ? "teacher"
      : isStudent.value
        ? "student"
        : "coordinator";
    if (loadedFor === role) return;
    loadedFor = role;
    const mine = ++indexSeq;
    indexLoading.value = true;
    indexFailed.value = false;

    try {
      await loadIndex();
    } finally {
      // Una carga más nueva (otro rol) manda: la tardía no toca el estado.
      if (mine === indexSeq) {
        // Si falló, se libera el rol para que reintentar vuelva a pedirlo.
        if (indexFailed.value) loadedFor = null;
        indexLoading.value = false;
      }
    }
  };

  /** Reintento manual tras un fallo del índice o de la búsqueda. */
  const retryIndex = () => {
    if (isTeacher.value) scheduleSearch(0);
    return ensureLoaded();
  };

  const loadIndex = async () => {
    /*
     * Cada rol pide lo suyo: los endpoints del alumno son `authorize:STUDENT` y
     * responderían 403 a un docente.
     */
    if (isTeacher.value) {
      await loadTeacher();
      return;
    }
    if (!isStudent.value) {
      const { data, error } = await safeRequest(
        () => coordinatorService.quotas(),
        { showAlert: false },
      );
      indexFailed.value = !!error;
      cohorts.value = data ?? [];
      return;
    }

    const [coursesResp, pathsResp] = await Promise.all([
      safeRequest(() => studentService.courses(), { showAlert: false }),
      safeRequest(() => studentService.learningPaths(), { showAlert: false }),
    ]);
    if (coursesResp.error || pathsResp.error) indexFailed.value = true;
    const list = coursesResp.data ?? [];
    paths.value = pathsResp.data ?? [];

    /*
     * El listado no trae clases ni evaluaciones: se piden los detalles de los
     * cursos accesibles para poder buscarlas. Los bloqueados se omiten — no
     * tienen contenido todavía.
     */
    const details = await Promise.all(
      list
        .filter((c) => c.progressStatus !== "locked")
        .map((c) =>
          safeRequest(() => studentService.course(c.id), { showAlert: false }),
        ),
    );

    const byId = new Map(
      details.flatMap(({ data: detail }) =>
        detail ? [[detail.id, detail]] : [],
      ),
    );

    courses.value = list.map((c) => byId.get(c.id) ?? c);
  };

  return {
    helpText,
    placeholder,
    suggestions,
    results,
    ensureLoaded,
    indexLoading: computed(() =>
      isTeacher.value
        ? searching.value && !results.value.length
        : indexLoading.value,
    ),
    indexFailed: computed(() =>
      isTeacher.value ? searchFailed.value : indexFailed.value,
    ),
    retryIndex,
  };
}
