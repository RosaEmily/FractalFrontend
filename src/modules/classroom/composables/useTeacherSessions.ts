import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import teacherService from "../services/teacher.service";
import type {
  RosterDTO,
  TeacherCourseDTO,
  TeacherSessionDTO,
} from "../dto/teacher.dto";
import {
  formatDate,
  formatTimeRange,
  joinMeta,
  weekdayLabel,
} from "../utils/format";

export function useTeacherSessions() {
  const route = useRoute();
  const toastStore = useToastStore();

  const courses = ref<TeacherCourseDTO[]>([]);
  const sessions = ref<TeacherSessionDTO[]>([]);
  const roster = ref<RosterDTO | null>(null);

  const selectedCourse = ref<number | null>(null);
  const selectedSession = ref<number | null>(null);

  const loading = ref(true);
  const loadingRoster = ref(false);
  const saving = ref(false);

  /** Marcas en edición: alumno → 0/1/2. Se vuelca al guardar. */
  const marks = ref<Record<number, number>>({});

  /**
   * Alumnos seleccionados para marcar en lote.
   *
   * Sin esto, pasar lista a 30 alumnos son 30 clics: el diseño resuelve el caso
   * frecuente —"casi todos vinieron"— seleccionando y marcando de una vez.
   */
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

  /**
   * Guarda las marcas indicadas contra la API.
   *
   * ⚠️ El aula NO tiene botón de guardar: marcar ES guardar, como el resto de las
   * pantallas del docente. Antes había un "Guardar asistencia" al pie, y eso
   * dejaba la lista marcada en pantalla pero sin persistir — si el docente
   * cerraba la clase o cambiaba de sesión, perdía todo sin aviso.
   *
   * ⚠️ Si el servidor falla se REVIERTE la marca en pantalla: dejarla puesta
   * afirmaría que quedó registrada algo que no se guardó, que es peor que no
   * haberla marcado.
   */
  const persist = async (ids: number[], value: number) => {
    const previous = ids.map((id) => [id, marks.value[id]] as const);

    ids.forEach((id) => (marks.value[id] = value));

    saving.value = true;
    const { data, error } = await safeRequest(() =>
      teacherService.saveAttendance(
        currentSession.value!.id,
        ids.map((id) => ({ enrollment_course_id: id, attended: value })),
      ),
    );
    saving.value = false;

    if (error || !data) {
      previous.forEach(([id, was]) => {
        if (was === undefined) delete marks.value[id];
        else marks.value[id] = was;
      });

      return;
    }

    // El roster trae `attended_at`, que es la columna "Entrada": sin recargar,
    // la hora de ingreso se quedaría vacía tras marcar.
    if (currentSession.value) await loadRoster(currentSession.value.id);
  };

  /** Marca a UN alumno. */
  const markOne = (id: number, value: number) => {
    if (!currentSession.value || saving.value) return;

    void persist([id], value);
  };

  /** Aplica una marca a todos los seleccionados y limpia la selección. */
  const markSelected = async (value: number) => {
    if (!currentSession.value || !selected.value.length || saving.value) return;

    const ids = [...selected.value];
    selected.value = [];

    await persist(ids, value);
  };

  const currentSession = computed(
    () => sessions.value.find((s) => s.id === selectedSession.value) ?? null,
  );

  const currentCourse = computed(
    () => courses.value.find((c) => c.id === selectedCourse.value) ?? null,
  );

  /*
   * Aplica lo guardado desde la RESPUESTA, sin recargar: el enlace del curso pasa
   * a sus clases pendientes (igual que en la API); el de una clase, solo a ella.
   */
  const onMeetLinkSaved = (
    scope: "course" | "session",
    link: string | null,
  ) => {
    if (scope === "course") {
      if (currentCourse.value) currentCourse.value.meet_link = link;
      sessions.value
        .filter((s) => s.status === 0)
        .forEach((s) => (s.meet_link = link));
    } else if (currentSession.value) {
      currentSession.value.meet_link = link;
    }
  };

  /**
   * Cabecera del detalle: `SESIÓN 1 · LUNES 24 FEB 2025 · 19:00–21:00`.
   *
   * ⚠️ Se une solo lo que EXISTE. Cosiendo los `·` en la plantilla, una sesión
   * sin hora —más de la mitad de las que hay cargadas— terminaba en un separador
   * suelto seguido del marcador de dato vacío.
   */
  const sessionMeta = computed(() => {
    const session = currentSession.value;
    if (!session) return "";

    const date = [
      weekdayLabel(session.session_date),
      formatDate(session.session_date, true),
    ]
      .filter(Boolean)
      .join(" ");

    return joinMeta(
      session.name ?? "Sesión",
      date,
      formatTimeRange(session.start_time, session.end_time),
    );
  });

  /** Una clase cerrada no se re-marca desde acá: la corrige coordinación. */
  const editable = computed(() => currentSession.value?.status === 0);

  /**
   * Alumnos con asistencia ya registrada.
   *
   * ⚠️ Sale del ROSTER (lo guardado), no de `marks` (lo pulsado en esta visita):
   * con el guardado automático son lo mismo al marcar, pero al entrar de nuevo a
   * una clase a medio pasar `marks` está vacío y el aviso diría "0 de 10
   * marcados" sobre una lista que ya tiene marcas.
   */
  const markedCount = computed(
    () =>
      (roster.value?.students ?? []).filter((s) => s.attended !== null).length,
  );

  const loadSessions = async (offerCourseId: number) => {
    const { data } = await safeRequest(() =>
      teacherService.sessions(offerCourseId),
    );
    sessions.value = data ?? [];
    // Se abre en la primera clase sin dictar, que es la que toca marcar.
    selectedSession.value =
      sessions.value.find((s) => s.status === 0)?.id ??
      sessions.value[0]?.id ??
      null;
  };

  const loadRoster = async (classSessionId: number) => {
    loadingRoster.value = true;
    const { data } = await safeRequest(() =>
      teacherService.roster(classSessionId),
    );
    roster.value = data;

    // Se parte de lo ya registrado para no pisar marcas previas al guardar.
    marks.value = Object.fromEntries(
      (data?.students ?? [])
        .filter((s) => s.attended !== null)
        .map((s) => [s.enrollment_course_id, s.attended as number]),
    );
    loadingRoster.value = false;
  };

  const closeSession = async () => {
    if (!currentSession.value) return;

    saving.value = true;
    const { data } = await safeRequest(() =>
      teacherService.closeSession(currentSession.value!.id),
    );
    saving.value = false;

    if (data) {
      toastStore.showToastSuccess({ detail: "Clase marcada como dictada." });
      if (selectedCourse.value) await loadSessions(selectedCourse.value);
      if (currentSession.value) await loadRoster(currentSession.value.id);
    }
  };

  watch(selectedCourse, async (id) => {
    if (id) await loadSessions(id);
  });

  watch(selectedSession, async (id) => {
    // La selección es de OTRA clase: marcarla en lote acá sería en la equivocada.
    selected.value = [];
    if (id) await loadRoster(id);
  });

  onMounted(async () => {
    const { data } = await safeRequest(() => teacherService.courses());
    courses.value = (data ?? []).filter((c) => c.sessions_total > 0);

    // El curso puede venir preseleccionado desde "Mis cursos".
    const fromQuery = Number(route.query.course);
    selectedCourse.value =
      courses.value.find((c) => c.id === fromQuery)?.id ??
      courses.value.find((c) => c.state === "in_progress")?.id ??
      courses.value[0]?.id ??
      null;

    loading.value = false;
  });

  return {
    courses,
    sessions,
    roster,
    selectedCourse,
    selectedSession,
    loading,
    loadingRoster,
    saving,
    marks,
    selected,
    allSelected,
    toggleAll,
    toggleOne,
    markOne,
    markSelected,
    currentSession,
    currentCourse,
    onMeetLinkSaved,
    sessionMeta,
    editable,
    markedCount,
    closeSession,
  };
}
