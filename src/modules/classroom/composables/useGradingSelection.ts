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
  /** Qué filas están en edición: el documento de un alumno, `"ALL"`, o nada. */
  const editing = ref<string | "ALL" | null>(null);

  const isEditing = (document: string): boolean =>
    editing.value === "ALL" || editing.value === document;

  /** Alumnos marcados para guardar en lote. */
  const selectedRows = ref<string[]>([]);

  /*
   * El checkbox solo tiene sentido en filas que se están editando: al salir de
   * edición se descartan las que ya no lo están, o quedaría una selección que no
   * se puede guardar.
   */
  watch(editing, () => {
    selectedRows.value = selectedRows.value.filter((doc) => isEditing(doc));
  });

  const editableRows = computed(() =>
    (data.value?.students ?? []).filter((s) => isEditing(s.document_number)),
  );

  const allRowsSelected = computed(
    () =>
      selectedRows.value.length > 0 &&
      selectedRows.value.length === editableRows.value.length,
  );

  const toggleAllRows = () => {
    selectedRows.value = allRowsSelected.value
      ? []
      : editableRows.value.map((s) => s.document_number);
  };

  const toggleRow = (document: string) => {
    const index = selectedRows.value.indexOf(document);

    if (index === -1) selectedRows.value.push(document);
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
