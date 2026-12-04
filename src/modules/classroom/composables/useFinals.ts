import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import teacherService from "../services/teacher.service";
import type { FinalsDTO, TeacherCourseDTO } from "../dto/teacher.dto";
import { formatDate, formatScore } from "../utils/format";

/** Estado, derivados y acciones de la pantalla de actas y notas finales. */
export function useFinals() {
  const route = useRoute();
  const toastStore = useToastStore();

  const courses = ref<TeacherCourseDTO[]>([]);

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
   * (`teacher.jsx:752`): "no aparece habilitado" sin explicación manda a buscar
   * alumnos que faltan, cuando lo que falta suele ser el cuadro de evaluación.
   *
   * Los motivos son literales del diseño (`aulaMotivoSinActa`, jsx:726).
   */
  const blockedCourses = computed(() =>
    courses.value
      .filter((c) => !(Number(c.weight_total) > 0))
      .map((c) => ({
        id: c.id,
        name: c.course_name,
        group: c.offer_prefix ?? c.offer_name,
        reason: !c.sessions_total
          ? "Aún sin datos cargados"
          : "Sin cuadro de evaluación",
      })),
  );

  /** Alumnos sin nota final: es lo que queda por hacer antes de cerrar. */
  const missingFinals = computed(() =>
    data.value ? data.value.totals.students - data.value.totals.with_grade : 0,
  );

  /**
   * Promedio de las notas YA calculadas, no de todo el curso.
   *
   * Promediar contando como 0 a quien no tiene nota hundiría el número y haría
   * parecer que el aula va peor de lo que va.
   */
  const classAverage = computed(() => {
    const scores = (data.value?.students ?? [])
      .map((s) => Number(s.final_score))
      .filter((n) => Number.isFinite(n));

    if (!scores.length) return "—";

    return formatScore(scores.reduce((a, b) => a + b, 0) / scores.length);
  });

  /** Suma de pesos del curso seleccionado, para el stat del cuadro. */
  const weightTotal = computed(() => {
    const course = courses.value.find((c) => c.id === selectedCourse.value);

    return course ? Number(course.weight_total) : 0;
  });
  const selectedCourse = ref<number | null>(null);
  const loading = ref(true);
  const loadingTable = ref(false);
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

  /**
   * Por qué NO se puede cerrar, en una frase. El diseño lo pone como aviso rojo
   * sobre la lista de requisitos (`teacher.jsx:771`).
   *
   * La lista dice QUÉ falta; el aviso dice CUÁNTO, que es lo que permite estimar
   * el trabajo pendiente sin entrar a cada pantalla.
   */
  const blockingReason = computed(() => {
    const req = data.value?.requirements;

    if (!req || data.value?.can_close || data.value?.is_closed) return null;

    const parts: string[] = [];

    if (!req.has_evaluations)
      parts.push("el curso no tiene cuadro de evaluación");
    if (!req.has_students) parts.push("no hay alumnos matriculados");
    if (!req.weights_ok)
      parts.push(`los pesos suman ${weightTotal.value}% y no 100%`);
    if (req.missing_scores)
      parts.push(`quedan ${req.missing_scores} notas sin registrar`);
    if (req.pending_sessions)
      parts.push(`${req.pending_sessions} clases siguen pendientes`);

    if (!parts.length) return null;

    // `noUncheckedIndexedAccess`: el índice devuelve `T | undefined` aunque la
    // longitud esté comprobada.
    const list =
      parts.length === 1
        ? (parts[0] ?? "")
        : `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1] ?? ""}`;

    return `${list.charAt(0).toUpperCase()}${list.slice(1)}.`;
  });

  const load = async (offerCourseId: number) => {
    loadingTable.value = true;
    confirming.value = false;
    const { data: result } = await safeRequest(() =>
      teacherService.finals(offerCourseId),
    );
    data.value = result;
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

  onMounted(async () => {
    const { data: list } = await safeRequest(() => teacherService.courses());
    courses.value = list ?? [];

    const fromQuery = Number(route.query.course);
    selectedCourse.value =
      courses.value.find((c) => c.id === fromQuery)?.id ??
      courses.value.find((c) => c.state === "completed")?.id ??
      courses.value[0]?.id ??
      null;

    loading.value = false;
  });

  return {
    courses,
    data,
    selectedCourse,
    loading,
    loadingTable,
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
