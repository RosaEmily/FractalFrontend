import { computed, ref, type Ref } from "vue";
import type { RosterDTO } from "../dto/teacher.dto";

/**
 * Alumnos seleccionados para marcar asistencia en lote.
 *
 * Sin esto, pasar lista a 30 alumnos son 30 clics: el diseño resuelve el caso
 * frecuente —"casi todos vinieron"— seleccionando y marcando de una vez.
 */
export function useAttendanceSelection(roster: Ref<RosterDTO | null>) {
  const selected = ref<number[]>([]);

  const allSelected = computed(
    () =>
      selected.value.length > 0 &&
      selected.value.length === (roster.value?.students.length ?? 0),
  );

  const toggleAll = () => {
    selected.value = allSelected.value
      ? []
      : (roster.value?.students ?? []).map((s) => s.enrollment_course_id);
  };

  const toggleOne = (id: number) => {
    const index = selected.value.indexOf(id);

    if (index === -1) selected.value.push(id);
    else selected.value.splice(index, 1);
  };

  return { selected, allSelected, toggleAll, toggleOne };
}
