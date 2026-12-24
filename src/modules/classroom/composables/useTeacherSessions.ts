import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import teacherService from "../services/teacher.service";
import { useAttendanceSelection } from "./useAttendanceSelection";
import { useTeacherCourseGroups } from "./useTeacherCourseGroups";
import { useRouteQueryChange } from "./useRouteQueryChange";
import type {
  CourseMeetLinkDTO,
  RosterDTO,
  SessionMeetLinkDTO,
  TeacherSessionDTO,
  TeacherSessionsSummaryDTO,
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

  const { courses, groups, coursesFailed, loadCourses } =
    useTeacherCourseGroups();
  const sessions = ref<TeacherSessionDTO[]>([]);
  /** Total y dictadas de la lista: las calcula la API. */
  const summary = ref<TeacherSessionsSummaryDTO | null>(null);
  const roster = ref<RosterDTO | null>(null);

  const selectedCourse = ref<number | null>(null);
  const selectedSession = ref<number | null>(null);

  const loading = ref(true);
  /** Clases del curso en carga: sin esto el listado dice «sin clases» de más. */
  const loadingSessions = ref(false);
  /** Las clases o la lista de asistencia no llegaron: se ofrece reintentar. */
  const sessionsFailed = ref(false);
  const loadingRoster = ref(false);
  const rosterFailed = ref(false);
  const saving = ref(false);

  /** Marcas en edición: alumno → 0/1/2. Se vuelca al guardar. */
  const marks = ref<Record<number, number>>({});

  const { selected, allSelected, toggleAll, toggleOne } =
    useAttendanceSelection(roster);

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
    const sessionId = currentSession.value!.id;

    ids.forEach((id) => (marks.value[id] = value));

    saving.value = true;
    const { data, error } = await safeRequest(() =>
      teacherService.saveAttendance(
        sessionId,
        ids.map((id) => ({ enrollment_course_id: id, attended: value })),
      ),
    );
    saving.value = false;

    // Las marcas en pantalla ya son de otra clase: ni se revierten ni se recargan.
    const moved = sessionId !== selectedSession.value;

    if (error || !data) {
      if (moved) return;
      previous.forEach(([id, was]) => {
        if (was === undefined) delete marks.value[id];
        else marks.value[id] = was;
      });

      return;
    }

    // Una marca suelta se ve en la fila; el lote necesita confirmación explícita.
    if (ids.length > 1) {
      toastStore.showToastSuccess({
        detail: `Asistencia guardada para ${ids.length} alumnos.`,
      });
    }

    // El roster trae `attended_at`, que es la columna "Entrada": sin recargar,
    // la hora de ingreso se quedaría vacía tras marcar.
    if (!moved) await loadRoster(sessionId);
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
   * Aplica lo guardado desde la RESPUESTA del PATCH, sin recargar ni recalcular:
   * el del curso trae las sesiones ya refrescadas; el de una clase, esa sesión.
   */
  const onMeetLinkSaved = (data: CourseMeetLinkDTO | SessionMeetLinkDTO) => {
    if ("sessions" in data) {
      if (currentCourse.value) {
        currentCourse.value.meet_link = data.meet_link;
        currentCourse.value.meet_link_scope = data.meet_link_scope;
      }
      sessions.value = data.sessions;
      return;
    }

    const refreshed = data.session;
    if (!refreshed) return;

    sessions.value = sessions.value.map((s) =>
      s.id === refreshed.id ? refreshed : s,
    );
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

  /** Alumnos con asistencia ya registrada: lo cuenta la API sobre lo guardado. */
  const markedCount = computed(() => roster.value?.marked_count ?? 0);

  const latestSessions = useLatestRequest();
  const latestRoster = useLatestRequest();

  /** Clase pedida por la URL (`?session=`) mientras cargan las de su curso. */
  let wantedSession: number | null = null;

  /** `silent`: recarga tras cerrar una clase, sin volver al esqueleto. */
  const loadSessions = async (offerCourseId: number, silent = false) => {
    const isCurrent = latestSessions.begin();
    if (!silent) loadingSessions.value = true;
    sessionsFailed.value = false;
    const { data, error } = await safeRequest(() =>
      teacherService.sessions(offerCourseId),
    );
    if (!isCurrent()) return;
    loadingSessions.value = false;
    sessionsFailed.value = !data && !!error;
    sessions.value = data?.items ?? [];
    summary.value = data?.summary ?? null;
    // Sin clase pedida, la primera sin dictar: es la que toca marcar.
    const wanted = sessions.value.find((s) => s.id === wantedSession)?.id;
    wantedSession = null;
    selectedSession.value =
      wanted ??
      sessions.value.find((s) => s.status === 0)?.id ??
      sessions.value[0]?.id ??
      null;
  };

  const loadRoster = async (classSessionId: number) => {
    const isCurrent = latestRoster.begin();
    loadingRoster.value = true;
    rosterFailed.value = false;
    const { data, error } = await safeRequest(() =>
      teacherService.roster(classSessionId),
    );
    if (!isCurrent()) return;
    roster.value = data;
    rosterFailed.value = !data && !!error;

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
      if (selectedCourse.value) await loadSessions(selectedCourse.value, true);
      if (currentSession.value) await loadRoster(currentSession.value.id);
    }
  };

  watch(selectedCourse, async (id) => {
    // El curso nuevo puede no tener clases: no debe quedar la lista del anterior.
    latestRoster.cancel();
    loadingRoster.value = false;
    rosterFailed.value = false;
    roster.value = null;
    marks.value = {};
    if (id) await loadSessions(id);
  });

  watch(selectedSession, async (id) => {
    // La selección es de OTRA clase: marcarla en lote acá sería en la equivocada.
    selected.value = [];
    if (id) await loadRoster(id);
  });

  const init = async () => {
    loading.value = true;
    await loadCourses();

    // El curso puede venir preseleccionado desde "Mis cursos"; curso y clase,
    // desde el buscador.
    wantedSession = Number(route.query.session) || null;
    const fromQuery = Number(route.query.course);
    selectedCourse.value =
      courses.value.find((c) => c.id === fromQuery)?.id ??
      courses.value.find((c) => c.state === "in_progress" && c.has_sessions)
        ?.id ??
      courses.value.find((c) => c.has_sessions)?.id ??
      null;

    loading.value = false;
  };

  onMounted(init);

  useRouteQueryChange((query) => {
    const course = courses.value.find((c) => c.id === Number(query.course))?.id;
    wantedSession = Number(query.session) || null;

    if (course && course !== selectedCourse.value) {
      selectedCourse.value = course;
    } else if (sessions.value.some((s) => s.id === wantedSession)) {
      selectedSession.value = wantedSession;
      wantedSession = null;
    }
  });

  /** Reintenta las clases del curso elegido; si no hay ninguno, todo. */
  const reload = () =>
    selectedCourse.value ? loadSessions(selectedCourse.value) : init();

  return {
    courses,
    groups,
    sessions,
    summary,
    roster,
    selectedCourse,
    selectedSession,
    loading,
    loadingRoster,
    rosterFailed,
    loadRoster,
    loadingSessions,
    sessionsFailed,
    coursesFailed,
    init,
    reload,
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
