import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ErrorCode } from "@/shared/constants/error-code";
import { safeRequest } from "@/shared/utils/request";
import studentService from "../services/student.service";
import type { Session, StudentAgenda } from "../models/classroom.model";
import { WEEKDAY_LABEL, WEEKDAY_ORDER } from "../constants/labels";
import { agendaTone } from "../constants/agenda";
import { layoutDay, MIN_DURATION } from "../utils/agenda-layout";
import type { PositionedSession } from "../utils/agenda-layout";
import {
  addDays,
  formatDate,
  formatMonth,
  minutesOf,
  mondayOf,
} from "../utils/format";
import { todayLima } from "@/shared/utils/lima-date";

/** Rejilla horaria: por defecto de 8:00 a 22:00; se amplía si hay clases fuera. */
const DEFAULT_FROM = 8;
const DEFAULT_TO = 22;
/** Alto de una hora en la rejilla, en rem. */
export const HOUR_ROW_REM = 3.5;

export function useStudentAgenda() {
  const router = useRouter();

  /** Clases agrupadas por día y por mes: la agrupación llega de la API. */
  const agenda = ref<StudentAgenda | null>(null);
  const sessions = computed(() => agenda.value?.items ?? []);
  const loading = ref(true);
  const failed = ref(false);
  const view = ref<"week" | "month" | "list">("week");

  const today = todayLima();
  const weekStart = ref(mondayOf(today));
  /** Mes visible en la vista Mes, como `YYYY-MM`. */
  const monthRef = ref(today.slice(0, 7));

  /** Cursos ocultos con el filtro de colores; vacío = se ve todo. */
  const hiddenCourses = ref<string[]>([]);

  /** Cursos del alumno con su color, para el filtro. */
  const courses = computed(() => {
    const names = new Set<string>();
    sessions.value.forEach((session) => {
      if (session.courseName) names.add(session.courseName);
    });

    return [...names]
      .sort((a, b) => a.localeCompare(b, "es"))
      .map((name) => ({
        name,
        hidden: hiddenCourses.value.includes(name),
        dot: agendaTone(name).dot,
        tone: agendaTone(name).event,
      }));
  });

  const isVisible = (session: Session) =>
    !session.courseName || !hiddenCourses.value.includes(session.courseName);

  /** Clases de un día sin las de los cursos ocultos. */
  const sessionsOf = (date: string) =>
    (agenda.value?.byDay[date] ?? []).filter(isVisible);

  /** Oculta o muestra un curso; siempre queda al menos uno a la vista. */
  const toggleCourse = (name: string) => {
    if (hiddenCourses.value.includes(name)) {
      hiddenCourses.value = hiddenCourses.value.filter((n) => n !== name);
    } else if (hiddenCourses.value.length < courses.value.length - 1) {
      hiddenCourses.value = [...hiddenCourses.value, name];
    }
  };

  const showAllCourses = () => {
    hiddenCourses.value = [];
  };

  const weekDays = computed(() =>
    WEEKDAY_ORDER.map((key, index) => ({
      key,
      label: WEEKDAY_LABEL[key] ?? key,
      date: addDays(weekStart.value, index),
    })),
  );

  /** Primera y última hora de la rejilla: la de siempre, o más si una clase la pasa. */
  const hourFrom = computed(() => {
    const starts = sessions.value
      .filter((session) => session.startTime)
      .map((session) => Math.floor(minutesOf(session.startTime) / 60));

    return Math.max(0, Math.min(DEFAULT_FROM, ...starts));
  });

  const hourTo = computed(() => {
    const ends = sessions.value
      .filter((session) => session.startTime)
      .map((session) =>
        Math.ceil(
          Math.max(
            minutesOf(session.endTime ?? session.startTime),
            minutesOf(session.startTime) + MIN_DURATION,
          ) / 60,
        ),
      );

    return Math.min(24, Math.max(DEFAULT_TO, ...ends));
  });

  /** Una fila por hora: cada una es el tramo que EMPIEZA en esa hora. */
  const hours = computed(() =>
    Array.from(
      { length: hourTo.value - hourFrom.value },
      (_, i) => hourFrom.value + i,
    ),
  );

  /** Clases de la semana visible por día, ya repartidas en columnas si se pisan. */
  const positioned = computed(() => {
    const map = new Map<string, PositionedSession[]>();

    weekDays.value.forEach(({ date }) => {
      const list = sessionsOf(date);
      if (list.length) map.set(date, layoutDay(list));
    });

    return map;
  });

  /** Posición y ancho del bloque en la rejilla (rem y porcentajes). */
  const blockStyle = ({ session, column, columns }: PositionedSession) => {
    const start = minutesOf(session.startTime);
    const end = minutesOf(session.endTime ?? session.startTime);
    const duration = Math.max(end - start, MIN_DURATION);

    return {
      top: `${(start / 60 - hourFrom.value) * HOUR_ROW_REM}rem`,
      height: `${(duration / 60) * HOUR_ROW_REM - 0.125}rem`,
      left: `calc(${(column / columns) * 100}% + 0.125rem)`,
      width: `calc(${100 / columns}% - 0.25rem)`,
    };
  };

  /** Próximas clases por mes (agrupadas por la API); solo se rotula el mes. */
  const upcoming = computed<[string, Session[]][]>(() =>
    (agenda.value?.upcomingByMonth ?? [])
      .map((group): [string, Session[]] => [
        formatMonth(`${group.month}-01`),
        group.sessions.filter(isVisible),
      ])
      .filter(([, list]) => list.length),
  );

  const shiftWeek = (weeks: number) => {
    weekStart.value = addDays(weekStart.value, weeks * 7);
  };

  const goToday = () => {
    weekStart.value = mondayOf(today);
    monthRef.value = today.slice(0, 7);
  };

  /** Desde el "+N más" del mes: abre ese día dentro de su semana. */
  const openDay = (date: string) => {
    weekStart.value = mondayOf(date);
    view.value = "week";
  };

  /** Flechas de la barra: avanzan o retroceden según la vista. */
  const shift = (direction: 1 | -1) => {
    if (view.value === "week") shiftWeek(direction);
    else if (view.value === "month") shiftMonth(direction);
  };

  /**
   * Rejilla del mes: 6 semanas completas desde el lunes de la primera.
   *
   * Se recortan las filas que quedan enteras fuera del mes — un mes que arranca
   * lunes ocupa 5 semanas, no 6, y dejar una fila vacía abajo descuadra la
   * tarjeta.
   */
  const monthCells = computed(() => {
    const [year, month] = monthRef.value.split("-").map(Number);
    if (!year || !month) return [];

    const first = `${monthRef.value}-01`;
    const start = mondayOf(first);
    const all = Array.from({ length: 42 }, (_, i) => addDays(start, i));

    const firstOutside = all.findIndex((d) => d.slice(0, 7) > monthRef.value);
    const visible =
      firstOutside === -1 ? all : all.slice(0, Math.ceil(firstOutside / 7) * 7);

    return visible.map((date) => ({
      date,
      day: Number(date.slice(8)),
      outside: date.slice(0, 7) !== monthRef.value,
      isToday: date === today,
      sessions: sessionsOf(date),
    }));
  });

  const shiftMonth = (months: number) => {
    const [year, month] = monthRef.value.split("-").map(Number);
    if (!year || !month) return;

    const next = new Date(Date.UTC(year, month - 1 + months, 1));
    monthRef.value = next.toISOString().slice(0, 7);
  };

  /** Título del rango visible, según la vista. */
  const rangeLabel = computed(() => {
    if (view.value === "week") {
      return `${formatDate(weekStart.value)} – ${formatDate(addDays(weekStart.value, 6), true)}`;
    }
    if (view.value === "month") {
      return formatMonth(`${monthRef.value}-01`);
    }
    return "";
  });

  const openSession = (session: Session) => {
    router.push({
      name: "classroom-session",
      params: { sessionId: session.id },
      query: { from: "classroom-agenda" },
    });
  };

  const load = async () => {
    loading.value = true;
    failed.value = false;
    const { data, error } = await safeRequest(() => studentService.agenda(), {
      showAlert: false,
    });
    // Una petición cancelada por otra más nueva no es un fallo: manda la nueva.
    if (error?.code === ErrorCode.REQUEST_CANCELLED) return;
    agenda.value = data;
    failed.value = !!error;
    loading.value = false;
  };

  onMounted(load);

  return {
    sessions,
    loading,
    failed,
    load,
    view,
    today,
    weekStart,
    weekDays,
    hours,
    hourFrom,
    positioned,
    blockStyle,
    shift,
    upcoming,
    shiftWeek,
    goToday,
    monthCells,
    shiftMonth,
    rangeLabel,
    openSession,
    openDay,
    courses,
    toggleCourse,
    showAllCourses,
  };
}
