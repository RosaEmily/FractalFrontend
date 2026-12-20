import { computed, ref, type Ref } from "vue";
import type { GradebookDTO } from "../dto/teacher.dto";
import { cellKey } from "../utils/gradingCells";
import type { useGradingView } from "./useGradingView";

type ScoreOf = ReturnType<typeof useGradingView>["scoreOf"];

/**
 * Comentario por nota, aparte de la nota misma.
 *
 * ⚠️ Va en su propio registro y NO en `edits`: una celda puede tener comentario
 * sin tocar la nota (corregir una devolución) y al revés. Mezclarlos haría que
 * escribir un comentario mandara `score: null` y borrara la nota.
 */
export function useGradingFeedback(
  data: Ref<GradebookDTO | null>,
  scoreOf: ScoreOf,
) {
  const feedbackEdits = ref<Record<string, string>>({});

  /**
   * Celda cuyo comentario está abierto. Solo una a la vez: dos popovers abiertos
   * se solapan y no se sabe cuál se está escribiendo.
   */
  const openFeedback = ref<string | null>(null);

  const toggleFeedback = (studentId: number, evaluationId: number) => {
    const key = cellKey(studentId, evaluationId);

    openFeedback.value = openFeedback.value === key ? null : key;
  };

  /*
   * La celda abierta se guarda por clave (`alumno:evaluación`) y la fila del
   * comentario necesita las dos partes por separado: el documento para saber
   * DEBAJO de qué fila se despliega, y el id para saber qué comentario edita.
   */
  const openParts = computed(() => {
    if (!openFeedback.value) return null;

    const [studentId, evaluationId] = openFeedback.value.split(":").map(Number);

    return { studentId, evaluationId };
  });

  const openRow = computed(() => {
    const id = openParts.value?.studentId;

    return (
      data.value?.students.find((s) => s.enrollment_course_id === id)
        ?.enrollment_course_id ?? null
    );
  });

  const openEvaluationId = computed(
    () => openParts.value?.evaluationId ?? null,
  );

  const openEvaluationName = computed(
    () =>
      data.value?.evaluations.find((e) => e.id === openEvaluationId.value)
        ?.name ?? "",
  );

  const feedbackOf = (studentIndex: number, evaluationId: number): string => {
    const key = cellKey(
      data.value?.students[studentIndex]?.enrollment_course_id ?? 0,
      evaluationId,
    );
    return (
      feedbackEdits.value[key] ??
      scoreOf(studentIndex, evaluationId)?.feedback ??
      ""
    );
  };

  /** Comentario actual de la celda abierta, para la fila desplegada. */
  const openFeedbackValue = (studentIndex: number): string =>
    openEvaluationId.value === null
      ? ""
      : feedbackOf(studentIndex, openEvaluationId.value);

  const onFeedback = (
    studentId: number,
    evaluationId: number,
    value: string,
  ) => {
    feedbackEdits.value[cellKey(studentId, evaluationId)] = value;
  };

  return {
    feedbackEdits,
    openFeedback,
    toggleFeedback,
    openRow,
    openEvaluationName,
    openEvaluationId,
    openFeedbackValue,
    feedbackOf,
    onFeedback,
  };
}
