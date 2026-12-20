import { computed, ref, watch, type Ref } from "vue";
import type { GradebookDTO } from "../dto/teacher.dto";

/**
 * Qué filas están en edición y cuáles están marcadas para guardar en lote.
 *
 * El diseño no deja la tabla siempre editable: se entra con el lápiz de una
 * fila (para corregir a un alumno) o con "Editar todo" en la cabecera. Así una
 * tabla de 30×5 celdas no es un campo minado donde cualquier clic cambia algo.
 */
export function useGradingSelection(data: Ref<GradebookDTO | null>) {
  /** Qué filas están en edición: el `enrollment_course_id` de un alumno, `"ALL"`, o nada. */
  const editing = ref<number | "ALL" | null>(null);

  const isEditing = (studentId: number): boolean =>
    editing.value === "ALL" || editing.value === studentId;

  /** Alumnos marcados para guardar en lote. */
  const selectedRows = ref<number[]>([]);

  /*
   * El checkbox solo tiene sentido en filas que se están editando: al salir de
   * edición se descartan las que ya no lo están, o quedaría una selección que no
   * se puede guardar.
   */
  watch(editing, () => {
    selectedRows.value = selectedRows.value.filter((id) => isEditing(id));
  });

  const editableRows = computed(() =>
    (data.value?.students ?? []).filter((s) =>
      isEditing(s.enrollment_course_id),
    ),
  );

  const allRowsSelected = computed(
    () =>
      selectedRows.value.length > 0 &&
      selectedRows.value.length === editableRows.value.length,
  );

  const toggleAllRows = () => {
    selectedRows.value = allRowsSelected.value
      ? []
      : editableRows.value.map((s) => s.enrollment_course_id);
  };

  const toggleRow = (studentId: number) => {
    const index = selectedRows.value.indexOf(studentId);

    if (index === -1) selectedRows.value.push(studentId);
    else selectedRows.value.splice(index, 1);
  };

  return {
    editing,
    isEditing,
    selectedRows,
    allRowsSelected,
    toggleAllRows,
    toggleRow,
  };
}
