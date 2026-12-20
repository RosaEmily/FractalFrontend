import { computed, type Ref } from "vue";
import type { GradebookDTO, TeacherCourseDTO } from "../dto/teacher.dto";
import { formatScore } from "../utils/format";

/** Valores derivados del registro de notas: escala, grilla, promedios y faltantes. */
export function useGradingView(
  data: Ref<GradebookDTO | null>,
  courses: Ref<TeacherCourseDTO[]>,
  selectedCourse: Ref<number | null>,
) {
  /** Mínima del grupo; el backend la resuelve (propia o heredada del curso). */
  const passingScore = computed(() => Number(data.value?.passing_score) || 0);

  /** Una nota por debajo de la mínima se pinta en rojo, como en el diseño. */
  const isFailing = (score: number | null | undefined): boolean =>
    score !== null && score !== undefined && score < passingScore.value;

  const isTaken = (evaluationId: number): boolean =>
    (data.value?.evaluations.find((e) => e.id === evaluationId)?.graded_count ??
      0) > 0;

  /** Celdas sin nota donde la evaluación ya existe: lo que falta por registrar. */
  /**
   * Reparto de columnas del diseño (`teacher.jsx:614`):
   * `36px minmax(200px,1fr) [92px por evaluación] 110px 56px`.
   *
   * ⚠️ El `1fr` de Alumno es quien absorbe el sobrante. Con una `<table>` pasaba
   * lo contrario —el ancho libre se repartía entre las columnas de nota— y la
   * columna del alumno quedaba vacía con todo apelotonado a la derecha.
   */
  const gridColumns = computed(() => {
    const evaluations = data.value?.evaluations.length ?? 0;

    return `2.25rem minmax(12.5rem,1fr) ${"5.75rem ".repeat(evaluations).trim()} 6.875rem 3.5rem`;
  });

  /** Mismo cálculo que el diseño: sin él las cabeceras se parten en 3 líneas. */
  const gridMinWidth = computed(() => {
    const evaluations = data.value?.evaluations.length ?? 0;

    return 292 + evaluations * 92 + 110 + (evaluations + 3) * 14;
  });

  /**
   * La escala real del curso, sacada del `max_score` de sus evaluaciones.
   *
   * ⚠️ El diseño escribe "Escala vigesimal, 0 a 20", pero **la escala es
   * configurable por evaluación** (`course_evaluations.max_score`): un cuadro
   * sobre 100 hacía que el texto mintiera. Se conserva la redacción y solo el
   * número sale del dato.
   *
   * Si las evaluaciones no comparten escala se nombran todas, porque entonces
   * "0 a 20" sería falso para la mitad de las columnas.
   */
  const scaleText = computed(() => {
    const scales = [
      ...new Set(
        (data.value?.evaluations ?? []).map((e) => Number(e.max_score)),
      ),
    ].filter((n) => Number.isFinite(n) && n > 0);

    if (!scales.length) return "Escala vigesimal, 0 a 20";

    if (scales.length === 1) {
      const max = scales[0] as number;

      return max === 20
        ? "Escala vigesimal, 0 a 20"
        : `Escala de 0 a ${formatScore(max)}`;
    }

    return `Escalas distintas por evaluación: ${scales
      .sort((a, b) => a - b)
      .map((n) => formatScore(n))
      .join(", ")}`;
  });

  /** Nombre del curso seleccionado: el aviso de notas faltantes lo nombra. */
  const courseName = computed(
    () =>
      courses.value.find((c) => c.id === selectedCourse.value)?.course_name ??
      "",
  );

  const missing = computed(() =>
    (data.value?.students ?? []).reduce(
      (total, student) =>
        total + student.scores.filter((s) => s.score === null).length,
      0,
    ),
  );

  /** Promedio del aula por evaluación, para la fila de cierre. */
  const averages = computed(() => {
    const result = new Map<number, number | null>();

    (data.value?.evaluations ?? []).forEach((evaluation) => {
      const scores = (data.value?.students ?? [])
        .map(
          (s) =>
            s.scores.find((x) => x.course_evaluation_id === evaluation.id)
              ?.score,
        )
        .filter((s): s is number => s !== null && s !== undefined);

      result.set(
        evaluation.id,
        scores.length
          ? scores.reduce((a, b) => a + b, 0) / scores.length
          : null,
      );
    });

    return result;
  });

  const scoreOf = (studentIndex: number, evaluationId: number) =>
    data.value?.students[studentIndex]?.scores.find(
      (s) => s.course_evaluation_id === evaluationId,
    ) ?? null;

  return {
    isFailing,
    isTaken,
    gridColumns,
    gridMinWidth,
    scaleText,
    courseName,
    missing,
    averages,
    scoreOf,
  };
}
