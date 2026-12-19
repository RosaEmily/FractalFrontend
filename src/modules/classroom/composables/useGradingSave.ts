import { computed, type Ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import teacherService from "../services/teacher.service";
import type { GradebookDTO } from "../dto/teacher.dto";

interface SaveState {
  data: Ref<GradebookDTO | null>;
  selectedCourse: Ref<number | null>;
  saving: Ref<boolean>;
  edits: Ref<Record<string, number | null>>;
  feedbackEdits: Ref<Record<string, string>>;
  editing: Ref<string | "ALL" | null>;
  selectedRows: Ref<string[]>;
}

/** Guardado de las notas y comentarios tocados. */
export function useGradingSave({
  data,
  selectedCourse,
  saving,
  edits,
  feedbackEdits,
  editing,
  selectedRows,
}: SaveState) {
  const toastStore = useToastStore();

  /** Celdas con nota o comentario tocado y aún sin guardar. */
  const dirtyCount = computed(
    () =>
      new Set([
        ...Object.keys(edits.value),
        ...Object.keys(feedbackEdits.value),
      ]).size,
  );

  const hasChanges = computed(() => dirtyCount.value > 0);

  /** Deja todo como estaba guardado y sale del modo edición. */
  const discard = () => {
    edits.value = {};
    feedbackEdits.value = {};
    selectedRows.value = [];
    editing.value = null;
  };

  /**
   * Guarda las notas tocadas.
   *
   * `onlyStudents` acota a unos alumnos concretos —el lápiz de una fila o la
   * selección múltiple—: sin él, guardar a uno arrastraría los cambios a medias
   * de las demás filas que el docente dejó abiertas.
   */
  const save = async (onlyStudents?: number[]): Promise<boolean> => {
    if (!selectedCourse.value) return false;
    // Nada que guardar no es un fallo: el docente puede salir del modo edición.
    if (!hasChanges.value) return true;

    const course = selectedCourse.value;
    saving.value = true;
    const { data: saved } = await safeRequest(() =>
      teacherService.saveGrades(
        selectedCourse.value as number,
        /*
         * Se envía la unión de celdas con nota tocada y celdas con comentario
         * tocado: cualquiera de las dos cosas es un cambio que guardar.
         */
        [
          ...new Set([
            ...Object.keys(edits.value),
            ...Object.keys(feedbackEdits.value),
          ]),
        ]
          .filter((key) =>
            onlyStudents
              ? onlyStudents.includes(Number(key.split(":")[0]))
              : true,
          )
          .map((key) => {
            const [studentId, evaluationId] = key.split(":").map(Number);
            const current = data.value?.students
              .find((s) => s.enrollment_course_id === studentId)
              ?.scores.find((x) => x.course_evaluation_id === evaluationId);

            return {
              enrollment_course_id: studentId as number,
              course_evaluation_id: evaluationId as number,
              // Si solo se tocó el comentario, se conserva la nota guardada.
              score:
                key in edits.value
                  ? (edits.value[key] ?? null)
                  : (current?.score ?? null),
              // Solo se tocó la nota: se conserva el comentario guardado.
              feedback:
                key in feedbackEdits.value
                  ? feedbackEdits.value[key]?.trim() || null
                  : (current?.feedback ?? null),
            };
          }),
      ),
    );
    saving.value = false;

    // Cambió de curso mientras guardaba: ese gradebook ya no es el que se ve.
    if (course !== selectedCourse.value) return !!saved;

    if (saved) {
      /*
       * El POST devuelve el gradebook recalculado, así que se pinta con eso en
       * vez de volver a pedirlo: eran dos peticiones seguidas al mismo endpoint.
       */
      data.value = saved;
      // Solo se descartan las ediciones enviadas: las de otras filas siguen pendientes.
      const sent = (key: string) =>
        !onlyStudents || onlyStudents.includes(Number(key.split(":")[0]));
      edits.value = Object.fromEntries(
        Object.entries(edits.value).filter(([key]) => !sent(key)),
      );
      feedbackEdits.value = Object.fromEntries(
        Object.entries(feedbackEdits.value).filter(([key]) => !sent(key)),
      );
      toastStore.showToastSuccess({ detail: "Notas guardadas." });
    }
    return !!saved;
  };

  /** El `enrollment_course_id` de un alumno: las notas se guardan por ese id. */
  const studentIdOf = (document: string): number | null =>
    data.value?.students.find((s) => s.document_number === document)
      ?.enrollment_course_id ?? null;

  /** Guarda lo editado y sale del modo edición (icono ✓ de fila o cabecera). */
  const saveEditing = async (document?: string) => {
    const ids = document
      ? [studentIdOf(document)].filter((id): id is number => id !== null)
      : undefined;

    // Si falló, las notas siguen en edición para no perderlas de vista.
    if (await save(ids)) editing.value = null;
  };

  /** Guarda solo las filas marcadas con el checkbox. */
  const saveSelected = async () => {
    const ids = selectedRows.value
      .map(studentIdOf)
      .filter((id): id is number => id !== null);

    if (await save(ids)) {
      selectedRows.value = [];
      editing.value = null;
    }
  };

  return { saveEditing, saveSelected, dirtyCount, discard };
}
