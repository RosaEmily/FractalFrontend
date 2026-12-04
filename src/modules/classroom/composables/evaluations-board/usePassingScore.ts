import { ref, type Ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import teacherService from "../../services/teacher.service";
import { DEFAULT_PASSING_SCORE } from "./constants";

/** Nota aprobatoria propia de la cohorte y su guardado. */
export function usePassingScore(selectedCourse: Ref<number | null>) {
  const toastStore = useToastStore();

  const savingScore = ref(false);

  /** Nota aprobatoria propia de esta cohorte; null hereda la del curso. */
  const customScore = ref<number | null>(null);
  const useCustomScore = ref(false);

  /**
   * Fija la nota mostrada y si la define el grupo.
   *
   * Se usa al cargar Y al guardar: la respuesta de ambos endpoints trae los dos
   * datos, así que la pantalla nunca tiene que adivinarlos.
   */
  const applyPassingScore = (
    score: number | string | null | undefined,
    isCustom: boolean | undefined,
  ) => {
    customScore.value = Number(score) || DEFAULT_PASSING_SCORE;
    useCustomScore.value = Boolean(isCustom);
  };

  /** Vuelve a la nota heredada del curso, sin guardar todavía. */
  const restoreCourseScore = () => {
    useCustomScore.value = false;
    customScore.value = DEFAULT_PASSING_SCORE;
  };

  /**
   * Persiste la nota aprobatoria del grupo.
   *
   * `silent` la encadena al guardado del cuadro sin un segundo toast: el docente
   * pulsó un botón, así que espera un solo mensaje.
   */
  const savePassingScore = async ({ silent = false } = {}): Promise<boolean> => {
    if (!selectedCourse.value) return false;

    /*
     * ⚠️ Con el check marcado y el campo vacío se mandaba `passing_score: null`,
     * que para la API significa "quita la nota propia y hereda la del curso" —
     * exactamente lo contrario de lo que el docente pidió, y sin ningún aviso.
     *
     * El caso es fácil de provocar: basta con borrar el número para escribir otro.
     */
    if (useCustomScore.value && customScore.value === null) {
      toastStore.showToastError({
        detail: "Escribe la nota aprobatoria del grupo o desmarca la casilla.",
      });
      return false;
    }

    savingScore.value = true;
    // Al encadenarse tras el cuadro, el indicador de carga ya lo lleva ese botón.
    const { data: saved } = await safeRequest(() =>
      teacherService.setPassingScore(
        selectedCourse.value as number,
        useCustomScore.value ? customScore.value : null,
      ),
    );
    savingScore.value = false;

    if (!saved) return false;

    /*
     * El PATCH responde con la nota que quedó vigente: al desmarcar el check, la
     * heredada del curso. Sin usarla, el campo seguía mostrando el valor que el
     * docente acababa de descartar.
     */
    applyPassingScore(saved.passing_score, saved.is_custom);

    if (!silent) {
      toastStore.showToastSuccess({ detail: "Nota aprobatoria actualizada." });
    }

    return true;
  };

  return {
    savingScore,
    customScore,
    useCustomScore,
    applyPassingScore,
    restoreCourseScore,
    savePassingScore,
  };
}
