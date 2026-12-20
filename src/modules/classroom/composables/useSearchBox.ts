import { computed, ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import studentService from "../services/student.service";
import teacherService from "../services/teacher.service";
import coordinatorService from "../services/coordinator.service";
import { useClassroomRole } from "./useClassroomRole";
import type { LearningPath, StudentCourse } from "../models/classroom.model";
import type {
  GradebookDTO,
  TeacherCourseDTO,
  TeacherSessionDTO,
} from "../dto/teacher.dto";
import type { QuotaDTO } from "../dto/coordinator.dto";
import {
  buildCoordinatorIndex,
  buildStudentIndex,
  buildTeacherIndex,
  searchIndex,
  type SearchItem,
} from "../components/search/search-index";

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

  const teacherCourses = ref<TeacherCourseDTO[]>([]);
  const teacherSessions = ref<TeacherSessionDTO[]>([]);

  /**
   * Alumnos y evaluaciones por curso del docente.
   *
   * El diseño incluye ambos en su índice (notify.jsx:142): buscar a un alumno
   * por nombre o DNI es el caso de uso principal del docente. Salen del
   * `gradebook`, que devuelve las dos cosas en UNA llamada por curso.
   */
  const teacherGradebooks = ref<{ course: string; data: GradebookDTO }[]>([]);
  const cohorts = ref<QuotaDTO[]>([]);

  /** Mientras se arma el índice el panel no debe decir «Sin resultados». */
  const indexLoading = ref(false);
  /** Falló la carga base del índice: se ofrece reintentar. */
  const indexFailed = ref(false);

  /**
   * Índice de búsqueda armado en el cliente.
   *
   * No hay endpoint de búsqueda: los datos del alumno ya están cargados y son
   * pocos (sus cursos, clases y evaluaciones). Pedirlos otra vez al servidor por
   * cada tecla sería peor que recorrerlos acá.
   */
  const teacherIndex = computed<SearchItem[]>(() =>
    buildTeacherIndex(
      teacherCourses.value,
      teacherSessions.value,
      teacherGradebooks.value,
    ),
  );

  const studentIndex = computed<SearchItem[]>(() =>
    buildStudentIndex(courses.value, paths.value),
  );

  const coordinatorIndex = computed<SearchItem[]>(() =>
    buildCoordinatorIndex(cohorts.value),
  );

  /**
   * Qué puede encontrar cada rol. Texto literal del diseño (notify.jsx:167).
   *
   * ⚠️ El del docente dice "alumnos por nombre o DNI" pero su índice solo tiene
   * cursos y clases: se ajusta a lo que la pantalla realmente busca, o prometería
   * una búsqueda que no existe.
   */
  const helpText = computed(() => {
    if (isTeacher.value) return "Cursos, temas de clase y evaluaciones.";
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
    [...new Set(index.value.map((item) => item.label))]
      .filter((label) => label.length <= 28)
      .slice(0, 4),
  );

  const results = computed(() => searchIndex(index.value, query.value));

  /** Cursos, clases, alumnos y evaluaciones del docente. */
  const loadTeacher = async () => {
    const [coursesResp, sessionsResp] = await Promise.all([
      safeRequest(() => teacherService.courses(), { showAlert: false }),
      safeRequest(() => teacherService.sessions(), { showAlert: false }),
    ]);
    if (coursesResp.error || sessionsResp.error) indexFailed.value = true;
    teacherCourses.value = coursesResp.data ?? [];
    teacherSessions.value = sessionsResp.data?.items ?? [];

    /*
     * Un `gradebook` por curso, en paralelo. Son pocos —un docente lleva 2 o 3
     * cursos— y cada uno trae sus alumnos Y sus evaluaciones, así que no hay un
     * endpoint más barato. Si alguno falla, el índice se arma sin él en vez de
     * quedarse sin buscador.
     */
    const books = await Promise.all(
      teacherCourses.value.map(async (course) => {
        const { data } = await safeRequest(
          () => teacherService.gradebook(course.id),
          { showAlert: false },
        );

        return data ? { course: course.course_name, data } : null;
      }),
    );

    teacherGradebooks.value = books.filter((b) => b !== null);
  };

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

  /** Reintento manual tras un fallo del índice. */
  const retryIndex = () => ensureLoaded();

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
    indexLoading,
    indexFailed,
    retryIndex,
  };
}
