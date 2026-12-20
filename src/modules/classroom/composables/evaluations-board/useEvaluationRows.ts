import { computed, ref, type Ref } from "vue";
import type { EvaluationTypeDTO, EvaluationsDTO } from "../../dto/teacher.dto";
import { DEFAULT_MAX_SCORE, type EvaluationRow } from "./constants";

/**
 * Filas del cuadro, en modo LECTURA o EDICIÓN, con su validación.
 *
 * Las filas son una COPIA de lo que devolvió la API: se manda el cuadro
 * completo y la API hace upsert (sin `id` crea, con `id` actualiza, lo que no
 * viaja se borra).
 */
export function useEvaluationRows(data: Ref<EvaluationsDTO | null>) {
  /** Catálogo del selector de tipo; se pide una vez y sirve para todos los cursos. */
  const types = ref<EvaluationTypeDTO[]>([]);

  /**
   * El diseño (`teacher.jsx` → `TeaEvalsFor`) alterna con el lápiz de la
   * cabecera, que al entrar se convierte en ✚ (agregar) y 💾 (guardar). En
   * lectura las filas son texto plano: sin inputs ni botón de quitar.
   *
   * ⚠️ Se fija al cargar en `!publicado`: un cuadro vacío abre listo para
   * escribir y uno ya guardado abre en lectura.
   */
  const editing = ref(false);
  const savingRows = ref(false);

  /**
   * Edición de la tarjeta "Escala y aprobación", INDEPENDIENTE del cuadro.
   *
   * Cambiar la nota mínima de un grupo no obliga a entrar a editar las
   * evaluaciones, y al revés. Fuera de edición los números son texto plano.
   */
  const editingScale = ref(false);
  const rows = ref<EvaluationRow[]>([]);

  /**
   * Nota máxima: UNA para todo el cuadro, no una por fila.
   *
   * `course_evaluations.max_score` es por evaluación en la BD, pero el diseño la
   * edita una sola vez ("ESCALA Y APROBACIÓN") y la aplica a todas.
   */
  const maxScore = ref<number | null>(DEFAULT_MAX_SCORE);

  const toRows = (): EvaluationRow[] =>
    (data.value?.evaluations ?? []).map((e) => ({
      id: e.id,
      name: e.name,
      evaluation_type_id: e.evaluation_type_id,
      weight: Number(e.weight),
      graded_count: e.graded_count,
    }));

  /** Suma en vivo de lo que se está editando. */
  const draftWeight = computed(
    () =>
      Math.round(
        rows.value.reduce((sum, r) => sum + (r.weight ?? 0), 0) * 100,
      ) / 100,
  );

  /**
   * Suma exigida y tolerancia: las entrega la API (`Classroom::weightsSumOk`)
   * en `totals`. La suma en vivo es solo ayuda; la decisión final es del
   * backend (422 al guardar). Sin datos cargados no se bloquea nada.
   */
  const weightTarget = computed(() => data.value?.totals.weight_target ?? null);

  const draftOk = computed(() => {
    const totals = data.value?.totals;
    if (!totals) return true;

    return (
      Math.abs(draftWeight.value - totals.weight_target) <=
      totals.weight_tolerance + 1e-9
    );
  });

  /** Nombre del tipo para el modo lectura, donde no hay select que lo muestre. */
  const typeName = (id: number | null): string =>
    types.value.find((t) => t.id === id)?.name ?? "—";

  /** Cuántas ya tienen notas: se muestran como "Calificada" y no se tocan. */
  const gradedCount = computed(
    () => rows.value.filter((r) => r.graded_count > 0).length,
  );

  /**
   * El peso de una fila nueva se autocompleta con lo que FALTA para 100.
   *
   * Es lo que hace el diseño (`Math.max(0, 100 - total)`): en un cuadro vacío la
   * primera fila nace con 100, y cada una siguiente con el resto.
   */
  const addRow = () =>
    rows.value.push({
      id: null,
      name: "",
      evaluation_type_id: types.value[0]?.id ?? null,
      weight: Math.max(
        0,
        Math.round(((weightTarget.value ?? 100) - draftWeight.value) * 100) /
          100,
      ),
      graded_count: 0,
    });

  /** Solo se quitan las que no tienen notas: la API rechazaría las demás. */
  const removeRow = (index: number) => {
    if (rows.value[index]?.graded_count) return;
    rows.value.splice(index, 1);
  };

  /**
   * Lo que la API exige y conviene avisar ANTES de mandar. Sin esto el error
   * llega como un 422 genérico que no dice qué fila falló.
   */
  const rowsError = computed<string | null>(() => {
    if (!rows.value.length) return null;

    if (rows.value.some((r) => !r.name.trim()))
      return "Cada evaluación necesita un nombre.";

    if (rows.value.some((r) => !r.evaluation_type_id))
      return "Cada evaluación necesita un tipo.";

    if (rows.value.some((r) => r.weight === null || r.weight < 0))
      return "Cada evaluación necesita un peso.";

    if (!maxScore.value || maxScore.value <= 0)
      return "La nota máxima debe ser mayor que cero.";

    if (!draftOk.value)
      return `Los pesos suman ${draftWeight.value}% y deben sumar ${weightTarget.value}%.`;

    return null;
  });

  return {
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
  };
}
