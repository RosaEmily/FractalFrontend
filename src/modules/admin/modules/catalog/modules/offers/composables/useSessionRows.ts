import { computed, ref } from "vue";
import dayjs from "dayjs";

import type { ScheduleInfo, SessionRow } from "../utils/sessions-schedule";
import type { SuggestedSessions } from "../models/offer-plan.model";

/**
 * Filas editables de `manage-sessions.vue`: alta, baja, relleno y numeración
 * (upsert por `schedule_id` + `session_date`, nunca borra).
 */
export function useSessionRows() {
  const rows = ref<SessionRow[]>([]);
  const schedules = ref<ScheduleInfo[]>([]);
  /** Fechas sugeridas por horario, calculadas por la API (`scheduleId` → sugerencia). */
  const suggested = ref<Record<number, SuggestedSessions>>({});

  /** Contador propio de claves: dos filas nuevas del mismo horario chocarían. */
  let seq = 0;
  const nextKey = (): string => `row-${(seq += 1)}`;
  const resetKeys = () => {
    seq = 0;
  };

  /** Fechas que la API sugiere para ese horario y todavía no tienen fila. */
  const missingDatesFor = (schedule: ScheduleInfo): string[] => {
    const taken = new Set(
      rows.value
        .filter((r) => r.scheduleId === schedule.scheduleId)
        .map((r) => r.sessionDate),
    );

    return (suggested.value[schedule.scheduleId]?.missing ?? []).filter(
      (d) => !taken.has(d),
    );
  };

  /**
   * Renumera "Sesión N" por fecha dentro del horario.
   *
   * El número sale del ORDEN CRONOLÓGICO, no del de creación: agregar una fecha
   * intermedia o corregir una fecha renumera el resto, y una lista donde la
   * Sesión 3 va antes que la 2 no se puede leer.
   *
   * ⚠️ No se renumera lo que ya está en la base: su nombre puede haberse editado
   * a mano ("Sesión 1 — repaso") y el docente lo ve así en el aula.
   */
  const renumber = (scheduleId: number) => {
    const own = rows.value
      .filter((r) => r.scheduleId === scheduleId)
      .sort((a, b) => a.sessionDate.localeCompare(b.sessionDate));

    own.forEach((row, index) => {
      if (!row.existing) row.name = `Sesión ${index + 1}`;
    });
  };

  const pushNewRow = (schedule: ScheduleInfo, date: string) => {
    rows.value.push({
      key: nextKey(),
      scheduleId: schedule.scheduleId,
      courseName: schedule.courseName,
      sessionDate: date,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      name: "",
      topic: "",
      meetLink: schedule.meetLink,
      existing: false,
      status: null,
    });
  };

  /**
   * Agrega las fechas que falten de ese horario, en orden.
   *
   * Solo AGREGA: nunca toca las filas que ya están, ni las cargadas de la base ni
   * las que el usuario acaba de escribir.
   */
  const fillSchedule = (schedule: ScheduleInfo): number => {
    const missing = missingDatesFor(schedule);

    for (const date of missing) pushNewRow(schedule, date);

    renumber(schedule.scheduleId);

    return missing.length;
  };

  /** Rellena todos los horarios de un curso. */
  const fillCourse = (courseSchedules: ScheduleInfo[]): number =>
    courseSchedules.reduce((total, s) => total + fillSchedule(s), 0);

  /**
   * Fechas YA OCUPADAS de un horario, salvo la de la propia fila.
   *
   * El upsert usa `schedule_id` + `session_date` como clave: dos filas con la
   * misma fecha son la misma clase, así que el servidor omitiría una. Se bloquean
   * en el calendario para que el choque no llegue al envío.
   *
   * ⚠️ La fila que se está editando NO se excluye a sí misma: si no, cambiar
   * cualquier otro campo obligaría a mover también la fecha.
   */
  const takenDatesFor = (scheduleId: number, exceptKey: string): Date[] =>
    rows.value
      .filter(
        (r) => r.scheduleId === scheduleId && r.key !== exceptKey && r.sessionDate,
      )
      .map((r) => dayjs(r.sessionDate, "YYYY-MM-DD").toDate())
      .filter((d) => !isNaN(d.getTime()));

  const addRow = (schedule: ScheduleInfo) => {
    const [next] = missingDatesFor(schedule);

    // El botón ya viene deshabilitado sin hueco; esto cubre el caso de carrera.
    if (!next) return;

    pushNewRow(schedule, next);
    renumber(schedule.scheduleId);
  };

  /*
   * Quitar una fila la saca del ENVÍO, no de la base: el endpoint nunca borra.
   * Por eso una clase que ya existe no se puede quitar — daría a entender que se
   * elimina, y volvería a aparecer en la próxima carga. Se borran desde Clases.
   */
  const removeRow = (row: SessionRow) => {
    rows.value = rows.value.filter((r) => r.key !== row.key);
    renumber(row.scheduleId);
  };

  const pendingCreate = computed(
    () => rows.value.filter((r) => !r.existing).length,
  );
  const pendingUpdate = computed(
    () => rows.value.filter((r) => r.existing).length,
  );

  const submitLabel = computed(() => {
    if (!rows.value.length) return "Guardar sesiones";

    const parts = [
      pendingCreate.value ? `Crear ${pendingCreate.value}` : "",
      pendingUpdate.value ? `Actualizar ${pendingUpdate.value}` : "",
    ].filter(Boolean);

    return parts.join(" · ");
  });

  return {
    rows,
    schedules,
    suggested,
    nextKey,
    resetKeys,
    missingDatesFor,
    fillSchedule,
    fillCourse,
    takenDatesFor,
    addRow,
    removeRow,
    submitLabel,
  };
}
