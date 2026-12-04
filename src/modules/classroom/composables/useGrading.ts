import { onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { safeRequest } from "@/shared/utils/request";
import teacherService from "../services/teacher.service";
import type { GradebookDTO, TeacherCourseDTO } from "../dto/teacher.dto";
import { cellKey } from "../utils/gradingCells";
import { useGradingView } from "./useGradingView";
import { useGradingSelection } from "./useGradingSelection";
import { useGradingFeedback } from "./useGradingFeedback";
import { useGradingSave } from "./useGradingSave";

/** Lógica del registro de notas del docente (estado, edición y guardado). */
export function useGrading() {
  const route = useRoute();

  const courses = ref<TeacherCourseDTO[]>([]);
  const data = ref<GradebookDTO | null>(null);
  const selectedCourse = ref<number | null>(null);
  const loading = ref(true);
  const loadingTable = ref(false);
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

  const { saveEditing, saveSelected } = useGradingSave({
    data,
    selectedCourse,
    saving,
    edits,
    feedbackEdits,
    editing,
    selectedRows,
  });

  const load = async (offerCourseId: number) => {
    loadingTable.value = true;
    edits.value = {};
    const { data: result } = await safeRequest(() =>
      teacherService.gradebook(offerCourseId),
    );
    data.value = result;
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

  onMounted(async () => {
    const { data: list } = await safeRequest(() => teacherService.courses());
    courses.value = list ?? [];

    const fromQuery = Number(route.query.course);
    selectedCourse.value =
      courses.value.find((c) => c.id === fromQuery)?.id ??
      courses.value.find((c) => c.state === "in_progress")?.id ??
      courses.value[0]?.id ??
      null;

    loading.value = false;
  });

  return {
    courses,
    data,
    selectedCourse,
    loading,
    loadingTable,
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
  };
}
