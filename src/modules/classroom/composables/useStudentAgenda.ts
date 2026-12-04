import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { safeRequest } from "@/shared/utils/request";
import studentService from "../services/student.service";
import type { Session } from "../models/classroom.model";
import { WEEKDAY_LABEL, WEEKDAY_ORDER } from "../constants/labels";
import {
  addDays,
  formatDate,
  formatMonth,
  minutesOf,
  mondayOf,
  toDay,
} from "../utils/format";

/** Rejilla horaria: de 8:00 a 22:00, 46px por hora. */
const HOUR_FROM = 8;
const HOUR_TO = 22;
export const PX_PER_HOUR = 46;

export function useStudentAgenda() {
  const router = useRouter();

  const sessions = ref<Session[]>([]);
  const loading = ref(true);
  const view = ref<"week" | "month" | "list">("week");

  const today = new Date().toISOString().slice(0, 10);
  const weekStart = ref(mondayOf(today));
  /** Mes visible en la vista Mes, como `YYYY-MM`. */
  const monthRef = ref(today.slice(0, 7));

  const weekDays = computed(() =>
    WEEKDAY_ORDER.map((key, index) => ({
      key,
      label: WEEKDAY_LABEL[key] ?? key,
      date: addDays(weekStart.value, index),
    })),
  );

  const hours = computed(() =>
    Array.from({ length: HOUR_TO - HOUR_FROM + 1 }, (_, i) => HOUR_FROM + i),
  );

  /** Clases de la semana visible, indexadas por día. */
  const byDay = computed(() => {
    const map = new Map<string, Session[]>();
    const end = addDays(weekStart.value, 6);

    sessions.value
      .filter((s) => toDay(s.date) >= weekStart.value && toDay(s.date) <= end)
      .forEach((s) => {
        const key = toDay(s.date);
        map.set(key, [...(map.get(key) ?? []), s]);
      });

    return map;
  });

  /**
   * Posición del bloque en la rejilla. Una clase sin hora no se puede ubicar, así
   * que se omite del calendario: aparece igual en la vista de lista.
   */
  const blockStyle = (session: Session) => {
    if (!session.startTime) return null;

    const start = minutesOf(session.startTime);
    const end = minutesOf(session.endTime ?? session.startTime);
    const duration = Math.max(end - start, 30);

    return {
      top: `${(start / 60 - HOUR_FROM) * PX_PER_HOUR}px`,
      height: `${(duration / 60) * PX_PER_HOUR}px`,
    };
  };

  /** Próximas clases agrupadas por mes, para la vista de lista. */
  const upcoming = computed(() => {
    const groups = new Map<string, Session[]>();

    sessions.value
      .filter((s) => !s.isDone)
      .forEach((s) => {
        const key = formatMonth(s.date);
        groups.set(key, [...(groups.get(key) ?? []), s]);
      });

    return [...groups.entries()];
  });

  const shiftWeek = (weeks: number) => {
    weekStart.value = addDays(weekStart.value, weeks * 7);
  };

  const goToday = () => {
    weekStart.value = mondayOf(today);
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
      sessions: sessions.value.filter((s) => toDay(s.date) === date),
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
      return `${formatDate(weekStart.value)} — ${formatDate(addDays(weekStart.value, 6), true)}`;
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
      query: { from: "classroom.agenda" },
    });
  };

  onMounted(async () => {
    const { data } = await safeRequest(() => studentService.agenda());
    sessions.value = data ?? [];
    loading.value = false;
  });

  return {
    sessions,
    loading,
    view,
    today,
    weekStart,
    weekDays,
    hours,
    byDay,
    blockStyle,
    upcoming,
    shiftWeek,
    goToday,
    monthCells,
    shiftMonth,
    rangeLabel,
    openSession,
  };
}
