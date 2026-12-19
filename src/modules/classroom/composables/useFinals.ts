import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import teacherService from "../services/teacher.service";
import { useTeacherCourseGroups } from "./useTeacherCourseGroups";
import type { FinalsDTO } from "../dto/teacher.dto";
import { formatDate, formatScore } from "../utils/format";

/** Estado, derivados y acciones de la pantalla de actas y notas finales. */
export function useFinals() {
  const route = useRoute();
  const toastStore = useToastStore();

  const { courses, groups, coursesFailed, loadCourses } =
    useTeacherCourseGroups();

  /**
   * ⚠️ El selector es el MISMO de las otras pantallas del docente, no pestañas.
   *
   * Estuvo con `AulaTabs` y el comentario decía que era "como en el diseño": no
   * lo era. `teacher.jsx` no usa `AulaTabs` ni una sola vez — las 4 pantallas
   * usan `AulaCourseSwitch`, y el estado del curso se comunica atenuando el que
   * no se puede cerrar, no metiéndolo en la etiqueta.
   */
  const data = ref<FinalsDTO | null>(null);

  /** "Revit Architecture · BIM-2026-03": lo que se va a cerrar, nombrado. */
  const courseLabel = computed(() => {
    const course = courses.value.find((c) => c.id === selectedCourse.value);

    if (!course) return "este curso";

    return `${course.course_name} · ${course.offer_prefix ?? course.offer_name}`;
  });

  /** Fin del curso: el aviso de cierre lo cita para justificar la urgencia. */
  const courseEndDate = computed(() => {
    const course = courses.value.find((c) => c.id === selectedCourse.value);

    return course?.end_date ? formatDate(course.end_date, true) : "—";
  });

  /**
   * Cursos del docente que NO pueden tener acta todavía, con su motivo.
   *
   * ⚠️ El diseño los AVISA en vez de solo atenuarlos en el selector
   * (`teacher.jsx:752`). Qué cursos están bloqueados y por qué (`acta_blocked`,
   * `acta_blocked_reason`, literales del diseño) lo decide la API.
   */
  const blockedCourses = computed(() =>
    courses.value
      .filter((c) => c.acta_blocked)
      .map((c) => ({
        id: c.id,
        name: c.course_name,
        group: c.offer_prefix ?? c.offer_name,
        reason: c.acta_blocked_reason ?? "",
      })),
  );

  /** Alumnos sin nota final: es lo que queda por hacer antes de cerrar. */
  const missingFinals = computed(() =>
    data.value ? data.value.totals.students - data.value.totals.with_grade : 0,
  );

  /** Promedio de las notas YA calculadas (lo entrega la API); `—` si ninguna. */
  const classAverage = computed(() =>
    formatScore(data.value?.totals.average),
  );

  /** Suma de pesos del curso seleccionado, para el stat del cuadro. */
  const weightTotal = computed(() => data.value?.totals.weight_total ?? 0);
  const selectedCourse = ref<number | null>(null);
  const loading = ref(true);
  const loadingTable = ref(false);
  /** El acta del curso no llegó: se ofrece reintentar. */
  const loadFailed = ref(false);
  const closing = ref(false);

  /** Paso intermedio: cerrar el acta no se puede deshacer. */
  const confirming = ref(false);

  /** Los requisitos, en el orden en que el docente los va cumpliendo. */
  const requirements = computed(() => {
    const req = data.value?.requirements;
    if (!req) return [];

    /*
     * Los TEXTOS son los del diseño (`teacher.jsx:776`), pero la lista es de 5 y
     * no de 3.
     *
     * ⚠️ El diseño solo dibuja los 3 últimos porque su mockup da por hecho que el
     * curso ya tiene cuadro y alumnos. La API valida los 5, así que ocultar los
     * dos primeros dejaría el botón bloqueado con TODO en "Cumple" y nada en
     * pantalla que explique por qué.
     */
    return [
      { label: "El curso tiene cuadro de evaluación", ok: req.has_evaluations },
      { label: "Hay alumnos matriculados", ok: req.has_students },
      { label: "Los pesos suman 100%", ok: req.weights_ok },
      {
        label: "Todas las evaluaciones calificadas",
        ok: req.all_graded,
        detail: req.missing_scores ? `faltan ${req.missing_scores}` : undefined,
      },
      {
        label: "Todas las clases marcadas como dictadas",
        ok: req.all_sessions_done,
        detail: req.pending_sessions
          ? `quedan ${req.pending_sessions}`
          : undefined,
      },
    ];
  });

  /** Por qué NO se puede cerrar, en una frase: la redacta la API. */
  const blockingReason = computed(() => data.value?.blocking_reason ?? null);

  const latest = useLatestRequest();

  const load = async (offerCourseId: number) => {
    const isCurrent = latest.begin();
    loadingTable.value = true;
    loadFailed.value = false;
    confirming.value = false;
    // Cerrar el acta es irreversible: nunca se muestran datos de otro curso.
    data.value = null;
    const { data: result } = await safeRequest(() =>
      teacherService.finals(offerCourseId),
    );
    if (!isCurrent()) return;
    data.value = result;
    loadFailed.value = !result;
    loadingTable.value = false;
  };

  const closeActa = async () => {
    if (!selectedCourse.value) return;

    closing.value = true;
    const { data: ok } = await safeRequest(() =>
      teacherService.closeActa(selectedCourse.value as number),
    );
    closing.value = false;
    confirming.value = false;

    if (ok) {
      toastStore.showToastSuccess({ detail: "Acta cerrada y publicada." });
      await load(selectedCourse.value);
    }
  };

  watch(selectedCourse, async (id) => {
    if (id) await load(id);
  });

  const init = async () => {
    loading.value = true;
    await loadCourses();

    const fromQuery = Number(route.query.course);
    selectedCourse.value =
      courses.value.find((c) => c.id === fromQuery)?.id ??
      courses.value.find((c) => c.state === "completed")?.id ??
      courses.value[0]?.id ??
      null;

    loading.value = false;
  };

  onMounted(init);

  /** Reintenta el curso elegido; si no hay ninguno, arranca de cero. */
  const reload = () =>
    selectedCourse.value ? load(selectedCourse.value) : init();

  return {
    courses,
    groups,
    data,
    selectedCourse,
    loading,
    loadingTable,
    loadFailed,
    coursesFailed,
    init,
    reload,
    closing,
    confirming,
    courseLabel,
    courseEndDate,
    blockedCourses,
    missingFinals,
    classAverage,
    weightTotal,
    requirements,
    blockingReason,
    closeActa,
  };
}
