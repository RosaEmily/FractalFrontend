import { onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { ErrorCode } from "@/shared/constants/error-code";
import { safeRequest } from "@/shared/utils/request";
import { useUnsavedGuard } from "@/shared/composables/useUnsavedGuard";
import teacherService from "../services/teacher.service";
import { useTeacherCourseGroups } from "./useTeacherCourseGroups";
import { useRouteQueryChange } from "./useRouteQueryChange";
import type { GradebookDTO } from "../dto/teacher.dto";
import { cellKey } from "../utils/gradingCells";
import { useGradingView } from "./useGradingView";
import { useGradingSelection } from "./useGradingSelection";
import { useGradingFeedback } from "./useGradingFeedback";
import { useGradingSave } from "./useGradingSave";

/** Lógica del registro de notas del docente (estado, edición y guardado). */
export function useGrading() {
  const route = useRoute();

  const { courses, groups, coursesFailed, loadCourses } =
    useTeacherCourseGroups();
  const data = ref<GradebookDTO | null>(null);
  const courseId = ref<number | null>(null);
  /** Con notas sin guardar, cambiar de curso pide confirmación. */
  const { guarded } = useUnsavedGuard(() => dirtyCount.value > 0);
  const selectedCourse = guarded(courseId);
  const loading = ref(true);
  const loadingTable = ref(false);
  /** El libro de notas del curso no llegó: se ofrece reintentar. */
  const loadFailed = ref(false);
  const saving = ref(false);

  /**
   * Notas en edición, indexadas por `alumno:evaluación`. Se inicializa con lo
   * guardado y solo se envía lo que el docente tocó.
   */
  const edits = ref<Record<string, number | null>>({});

  const {
    editing,
    isEditing,
    selectedRows,
    allRowsSelected,
    toggleAllRows,
    toggleRow,
  } = useGradingSelection(data);

  const {
    isFailing,
    isTaken,
    gridColumns,
    gridMinWidth,
    scaleText,
    courseName,
    missing,
    averages,
    scoreOf,
  } = useGradingView(data, courses, selectedCourse);

  const {
    feedbackEdits,
    openFeedback,
    toggleFeedback,
    openRow,
    openEvaluationName,
    openEvaluationId,
    openFeedbackValue,
    feedbackOf,
    onFeedback,
  } = useGradingFeedback(data, scoreOf);

  const { saveEditing, saveSelected, dirtyCount, discard } = useGradingSave({
    data,
    selectedCourse,
    saving,
    edits,
    feedbackEdits,
    editing,
    selectedRows,
  });

  let loadVersion = 0;

  const load = async (offerCourseId: number) => {
    const version = ++loadVersion;
    loadingTable.value = true;
    loadFailed.value = false;
    // Todo lo pendiente era del curso anterior: arrastrarlo lo enviaría al nuevo.
    edits.value = {};
    feedbackEdits.value = {};
    editing.value = null;
    selectedRows.value = [];
    openFeedback.value = null;
    const first = await safeRequest(() =>
      teacherService.gradebook(offerCourseId),
    );
    // Otra pantalla (el buscador) pidió lo mismo y la deduplicación abortó esta:
    // se reintenta una vez en vez de dejar la tabla en blanco.
    const retried =
      first.error?.code === ErrorCode.REQUEST_CANCELLED &&
      version === loadVersion
        ? await safeRequest(() => teacherService.gradebook(offerCourseId))
        : first;
    const result = retried.data;
    // Si el docente ya cambió de curso, esta respuesta es de otro: no se muestra
    // (guardar enviaría las notas de un curso al otro).
    if (version !== loadVersion) return;
    data.value = result;
    loadFailed.value = !result;
    loadingTable.value = false;
  };

  /**
   * ⚠️ `InputNumberCore` entrega `number | null` — ya no un string del DOM: el
   * campo vacío llega como `null`, que es justo lo que `save()` manda para borrar
   * una nota (null no es lo mismo que 0: el 0 significa que rindió y sacó cero).
   */
  const onEdit = (
    studentId: number,
    evaluationId: number,
    value: number | null,
  ) => {
    edits.value[cellKey(studentId, evaluationId)] = value;
  };

  watch(selectedCourse, async (id) => {
    if (id) await load(id);
  });

  const init = async () => {
    loading.value = true;
    await loadCourses();

    const fromQuery = Number(route.query.course);
    // Los cursos sin cuadro de evaluación salen deshabilitados en el selector:
    // no deben ser la elección por defecto.
    const usable = courses.value.filter((c) => !c.acta_blocked);
    selectedCourse.value =
      courses.value.find((c) => c.id === fromQuery)?.id ??
      usable.find((c) => c.state === "in_progress")?.id ??
      usable[0]?.id ??
      courses.value[0]?.id ??
      null;

    loading.value = false;
  };

  onMounted(init);

  useRouteQueryChange((query) => {
    const course = courses.value.find((c) => c.id === Number(query.course))?.id;
    if (course) selectedCourse.value = course;
  });

  /** Reintenta el curso elegido; si no hay ninguno, arranca de cero. */
  const reload = () =>
    selectedCourse.value ? load(selectedCourse.value) : init();

  return {
    courses,
    groups,
    data,
    selectedCourse,
    loading,
    loadingTable,
    loadFailed,
    coursesFailed,
    init,
    reload,
    saving,
    edits,
    editing,
    isEditing,
    selectedRows,
    allRowsSelected,
    toggleAllRows,
    toggleRow,
    isFailing,
    isTaken,
    cellKey,
    gridColumns,
    gridMinWidth,
    scaleText,
    courseName,
    missing,
    averages,
    scoreOf,
    onEdit,
    openFeedback,
    toggleFeedback,
    openRow,
    openEvaluationName,
    openEvaluationId,
    openFeedbackValue,
    feedbackOf,
    onFeedback,
    saveEditing,
    saveSelected,
    dirtyCount,
    discard,
  };
}
