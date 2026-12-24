import {
  computed,
  inject,
  onMounted,
  ref,
  watch,
  type InjectionKey,
} from "vue";
import { useRoute } from "vue-router";
import { safeRequest } from "@/shared/utils/request";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { useToastStore } from "@/shared/stores/useToastStore";
import { useUnsavedGuard } from "@/shared/composables/useUnsavedGuard";
import teacherService from "../services/teacher.service";
import { useTeacherCourseGroups } from "./useTeacherCourseGroups";
import { useRouteQueryChange } from "./useRouteQueryChange";
import type { EvaluationsDTO } from "../dto/teacher.dto";
import { DEFAULT_MAX_SCORE } from "./evaluations-board/constants";
import { useEvaluationRows } from "./evaluations-board/useEvaluationRows";
import { usePassingScore } from "./evaluations-board/usePassingScore";

export { DEFAULT_MAX_SCORE } from "./evaluations-board/constants";

export function useEvaluationsBoard() {
  const route = useRoute();
  const toastStore = useToastStore();

  const { courses, groups, coursesFailed, loadCourses } =
    useTeacherCourseGroups();
  const data = ref<EvaluationsDTO | null>(null);
  const courseId = ref<number | null>(null);
  const { guarded } = useUnsavedGuard(() => dirty());
  const selectedCourse = guarded(courseId);
  const loading = ref(true);
  const loadingTable = ref(false);
  /** La carga falló: no hay cuadro que editar ni guardar (guardar vacío borraría el real). */
  const loadFailed = ref(false);
  const latest = useLatestRequest();

  const {
    savingScore,
    scoreDirty,
    customScore,
    useCustomScore,
    inheritedScore,
    applyPassingScore,
    restoreCourseScore,
    savePassingScore,
  } = usePassingScore(selectedCourse);

  const {
    types,
    editing,
    savingRows,
    editingScale,
    rows,
    maxScore,
    toRows,
    draftWeight,
    draftOk,
    typeName,
    gradedCount,
    addRow,
    removeRow,
    rowsError,
  } = useEvaluationRows(data);

  /** Lo que se guarda del cuadro; sin filas la escala no viaja. */
  const boardKey = () =>
    JSON.stringify([
      rows.value.map((r) => [r.id, r.name, r.evaluation_type_id, r.weight]),
      rows.value.length ? maxScore.value : null,
    ]);
  const savedBoard = ref(boardKey());
  const dirty = () => boardKey() !== savedBoard.value || scoreDirty.value;

  /** El curso seleccionado, para el contador de alumnos del diseño. */
  const currentCourse = computed(() =>
    courses.value.find((c) => c.id === selectedCourse.value),
  );

  const saveRows = async ({ silent = false } = {}) => {
    if (!selectedCourse.value || rowsError.value || loadFailed.value)
      return false;

    /*
     * La nota aprobatoria se guarda SIEMPRE, incluso si el cuadro no cambió: es
     * el mismo botón para toda la tarjeta. Va primero para que su validación
     * (check marcado y campo vacío) corte antes de escribir las evaluaciones.
     */
    const scoreOk = await savePassingScore({ silent: true });
    if (!scoreOk) return false;

    savingRows.value = true;
    const course = selectedCourse.value;
    const { data: saved } = await safeRequest(() =>
      teacherService.saveEvaluations(
        selectedCourse.value as number,
        rows.value.map((r) => ({
          id: r.id,
          name: r.name.trim(),
          evaluation_type_id: r.evaluation_type_id as number,
          weight: r.weight as number,
          // La escala es del cuadro: va la misma en todas las filas.
          max_score: maxScore.value as number,
        })),
      ),
    );
    savingRows.value = false;

    // Cambió de curso mientras guardaba: esa respuesta es de otro cuadro.
    if (!saved || course !== selectedCourse.value) return !!saved;

    /*
     * El POST ya devuelve el cuadro guardado y sus totales, así que se pinta con
     * eso en vez de volver a pedirlo: un GET extra al mismo endpoint no aporta
     * nada y deja la pantalla con los datos viejos mientras viaja.
     *
     * Las filas se rehacen desde la respuesta —no desde `rows`— porque el
     * servidor asigna el `id` de las nuevas; sin eso, volver a guardar las
     * crearía duplicadas en lugar de actualizarlas.
     */
    data.value = saved;
    rows.value = toRows();
    savedBoard.value = boardKey();
    editing.value = false;

    /*
     * La nota aprobatoria se guarda junto con el cuadro, no con un botón propio:
     * el diseño pone UN solo "Guardar cuadro" para toda la pantalla, y "Nota
     * máxima" —que vive en la misma tarjeta— ya viajaba con las evaluaciones.
     * Dos botones para una tarjeta hacían imposible saber qué guardaba cuál.
     */
    if (!silent) {
      toastStore.showToastSuccess({ detail: "Cuadro de evaluación guardado." });
    }
    return true;
  };

  const load = async (offerCourseId: number) => {
    const isCurrent = latest.begin();
    loadingTable.value = true;
    loadFailed.value = false;
    const { data: result, error } = await safeRequest(() =>
      teacherService.evaluations(offerCourseId),
    );
    // Respuesta de un curso que ya no está seleccionado: guardarla mezclaría cuadros.
    if (!isCurrent()) return;
    loadFailed.value = !result && !!error;
    data.value = result;
    rows.value = toRows();
    // Un cuadro vacío abre en edición; uno ya definido, en lectura.
    editing.value = !loadFailed.value && rows.value.length === 0;

    /*
     * La escala sale de lo guardado (todas las filas comparten `max_score`); un
     * cuadro vacío parte del default institucional.
     */
    maxScore.value =
      Number(result?.evaluations[0]?.max_score) || DEFAULT_MAX_SCORE;

    /*
     * La nota vigente y su origen vienen del endpoint. Antes se asumía el default
     * institucional y `is_custom = false`, así que una nota propia del grupo se
     * mostraba como 13 heredado en cuanto se recargaba la pantalla.
     */
    applyPassingScore(
      result?.passing_score,
      result?.is_custom,
      result?.inherited_passing_score,
    );

    savedBoard.value = boardKey();
    loadingTable.value = false;
  };

  /**
   * Guarda la tarjeta de escala y sale de su edición.
   *
   * ⚠️ La nota máxima NO tiene endpoint propio: vive en cada evaluación
   * (`course_evaluations.max_score`), así que cambiarla obliga a re-guardar el
   * cuadro. Solo se hace si de verdad cambió, para no escribir evaluaciones por
   * tocar únicamente la nota mínima.
   */
  const saveScale = async () => {
    const scoreOk = await savePassingScore({ silent: true });
    if (!scoreOk) return;

    const savedMax = Number(data.value?.evaluations[0]?.max_score) || null;

    if (rows.value.length && savedMax !== maxScore.value) {
      if (!(await saveRows({ silent: true }))) return;
    }

    editingScale.value = false;
    toastStore.showToastSuccess({ detail: "Escala actualizada." });
  };

  watch(selectedCourse, async (id) => {
    // `load` reemplaza las filas: las anteriores son de OTRO cuadro y guardarlas
    // acá las mandaría al curso equivocado.
    rows.value = [];
    savedBoard.value = boardKey();
    if (id) await load(id);
  });

  const init = async () => {
    loading.value = true;
    const [, { data: typeList }] = await Promise.all([
      loadCourses(),
      safeRequest(() => teacherService.evaluationTypes(), { showAlert: false }),
    ]);
    types.value = typeList ?? [];

    const fromQuery = Number(route.query.course);
    selectedCourse.value =
      courses.value.find((c) => c.id === fromQuery)?.id ??
      courses.value.find((c) => c.state === "in_progress")?.id ??
      courses.value[0]?.id ??
      null;

    loading.value = false;
  };

  onMounted(init);

  useRouteQueryChange((query) => {
    const course = courses.value.find((c) => c.id === Number(query.course))?.id;
    if (course) selectedCourse.value = course;
  });

  return {
    courses,
    groups,
    selectedCourse,
    loading,
    loadingTable,
    loadFailed,
    coursesFailed,
    init,
    reload: () =>
      selectedCourse.value ? load(selectedCourse.value) : undefined,
    savingScore,
    customScore,
    useCustomScore,
    inheritedScore,
    types,
    editing,
    savingRows,
    editingScale,
    rows,
    maxScore,
    draftWeight,
    draftOk,
    typeName,
    currentCourse,
    gradedCount,
    addRow,
    removeRow,
    rowsError,
    saveRows,
    saveScale,
    restoreCourseScore,
  };
}

export type EvaluationsBoard = ReturnType<typeof useEvaluationsBoard>;

export const evaluationsBoardKey: InjectionKey<EvaluationsBoard> =
  Symbol("evaluationsBoard");

export const useInjectedEvaluationsBoard = (): EvaluationsBoard =>
  inject(evaluationsBoardKey) as EvaluationsBoard;
