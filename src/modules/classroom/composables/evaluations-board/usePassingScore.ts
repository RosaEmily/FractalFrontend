import { computed, ref, type Ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import teacherService from "../../services/teacher.service";

/** `0` es una nota válida: solo vacío o no numérico es "sin nota". */
const toNumberOrNull = (
  value: number | string | null | undefined,
): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/** Nota aprobatoria propia de la cohorte y su guardado. */
export function usePassingScore(selectedCourse: Ref<number | null>) {
  const toastStore = useToastStore();

  const savingScore = ref(false);

  /** Nota aprobatoria propia de esta cohorte; null hereda la del curso. */
  const customScore = ref<number | null>(null);
  const useCustomScore = ref(false);
  /** Nota que hereda el grupo del curso; la manda el backend. */
  const inheritedScore = ref<number | null>(null);

  const scoreKey = () => `${useCustomScore.value}:${useCustomScore.value ? customScore.value : ""}`;
  /** La nota vigente en el servidor, para saber si hay un cambio sin guardar. */
  const savedScoreKey = ref(scoreKey());
  const scoreDirty = computed(() => scoreKey() !== savedScoreKey.value);

  /**
   * Fija la nota mostrada y si la define el grupo.
   *
   * Se usa al cargar Y al guardar: la respuesta de ambos endpoints trae los dos
   * datos, así que la pantalla nunca tiene que adivinarlos.
   */
  const applyPassingScore = (
    score: number | string | null | undefined,
    isCustom: boolean | undefined,
    inherited?: number | string | null,
  ) => {
    customScore.value = toNumberOrNull(score);
    useCustomScore.value = Boolean(isCustom);
    if (inherited !== undefined)
      inheritedScore.value = toNumberOrNull(inherited);
    savedScoreKey.value = scoreKey();
  };

  /** Vuelve a la nota heredada del curso, sin guardar todavía. */
  const restoreCourseScore = () => {
    useCustomScore.value = false;
    customScore.value = inheritedScore.value;
  };

  /**
   * Persiste la nota aprobatoria del grupo.
   *
   * `silent` la encadena al guardado del cuadro sin un segundo toast: el docente
   * pulsó un botón, así que espera un solo mensaje.
   */
  const savePassingScore = async ({
    silent = false,
  } = {}): Promise<boolean> => {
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
    applyPassingScore(
      saved.passing_score,
      saved.is_custom,
      saved.inherited_passing_score,
    );

    if (!silent) {
      toastStore.showToastSuccess({ detail: "Nota aprobatoria actualizada." });
    }

    return true;
  };

  return {
    savingScore,
    scoreDirty,
    customScore,
    useCustomScore,
    inheritedScore,
    applyPassingScore,
    restoreCourseScore,
    savePassingScore,
  };
}
