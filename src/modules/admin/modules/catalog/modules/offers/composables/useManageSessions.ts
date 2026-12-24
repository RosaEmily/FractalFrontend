import type { ClassSessionBulkSkippedDTO } from "@/modules/admin/modules/enrollments/modules/class-sessions/dto/class-session.dto";
import { describeSkipped } from "@/modules/admin/modules/enrollments/modules/class-sessions/utils/class-session-bulk";
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";

import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import offerService from "../services/offer.service";
import type { Offer } from "../models/offer.model";
import classSessionService from "@/modules/admin/modules/enrollments/modules/class-sessions/services/class-session.service";
import type { ClassSession } from "@/modules/admin/modules/enrollments/modules/class-sessions/models/class-session.model";
import {
  collectSchedules,
  type ScheduleInfo,
} from "../utils/sessions-schedule";
import { useSessionRows } from "./useSessionRows";
import { useSessionGroups } from "./useSessionGroups";

/** Topes de la API: por página al listar y por envío al guardar. */
const PAGE_SIZE = 200;
const SAVE_BLOCK = 500;

/**
 * Estado y lógica de `manage-sessions.vue` (ver el comentario de esa página
 * para el contexto: upsert por `schedule_id` + `session_date`, nunca borra).
 */
export function useManageSessions() {
  const route = useRoute();
  const toastStore = useToastStore();

  const offerId = Number(route.params.id);
  const offer = ref<Offer | null>(null);
  const loading = ref(true);
  /** El programa o sus sesiones no llegaron: error con "Reintentar", no un vacío falso. */
  const loadFailed = ref(false);
  const saving = ref(false);
  /**
   * La carga de sesiones pudo ser parcial (falló o las páginas no suman el
   * total). Con datos incompletos no se regeneran fechas ni se guarda:
   * se duplicaría o pisaría lo que no llegó.
   */
  const incomplete = ref(false);

  const {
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
  } = useSessionRows();

  const { groups, missingTotal } = useSessionGroups(
    rows,
    schedules,
    missingDatesFor,
    suggested,
  );

  /** Filas tal como quedaron al cargar (con el cronograma ya rellenado). */
  const loadedRows = ref("[]");
  const dirty = computed(() => JSON.stringify(rows.value) !== loadedRows.value);

  const listAll = async () => {
    const byId = new Map<number, ClassSession>();
    let total = 0;
    let received = 0;
    for (let page = 1; ; page++) {
      const result = await classSessionService.list({ offer_id: offerId, page, limit: PAGE_SIZE });
      const items = (result?.items ?? []) as ClassSession[];
      items.forEach((item) => byId.set(item.id, item));
      received += items.length;
      total = result?.meta?.total ?? received;
      if (!items.length || received >= total) break;
    }
    return { items: [...byId.values()], total };
  };

  /** Rellena el programa entero. */
  const fillAll = () => {
    const added = schedules.value.reduce((t, s) => t + fillSchedule(s), 0);

    toastStore.showToastSuccess({
      summary: "Cronograma generado",
      detail: `Se agregaron ${added} sesión(es). Revisa los temas antes de guardar.`,
    });
  };

  const onFillCourse = (name: string, courseSchedules: ScheduleInfo[]) => {
    const added = fillCourse(courseSchedules);

    toastStore.showToastSuccess({
      summary: `Sesiones de ${name}`,
      detail: `Se agregaron ${added} sesión(es).`,
    });
  };

  const load = async (prefill = false) => {
    loading.value = true;

    const [{ data: detail }, { data: list }, { data: plan }] = await Promise.all([
      safeRequest(() => offerService.edit(offerId), { showAlert: false }),
      safeRequest(listAll, { showAlert: false }),
      safeRequest(() => offerService.suggestedSessions(offerId), {
        showAlert: false,
      }),
    ]);

    suggested.value = Object.fromEntries(
      (plan ?? []).map((item) => [item.scheduleId, item]),
    );
    offer.value = (detail as Offer | null) ?? null;
    loadFailed.value = !detail || !list;
    schedules.value = collectSchedules(offer.value?.courseItems ?? []);

    incomplete.value = !list || list.items.length < list.total;
    if (incomplete.value) {
      toastStore.showToastError({
        summary: "Sesiones incompletas",
        detail:
          "No se pudieron cargar todas las sesiones del programa. Recarga la página; mientras tanto no se puede guardar.",
      });
    }

    resetKeys();
    rows.value = (list?.items ?? [])
      .filter((s) => s.scheduleId !== null)
      // ⚠️ Ordenar por la CRUDA: `sessionDate` viene `DD/MM/YYYY`, y comparar
      // eso como texto ordena por día del mes.
      .sort((a, b) =>
        (a.sessionDateRaw ?? "").localeCompare(b.sessionDateRaw ?? ""),
      )
      .map((session) => ({
        key: nextKey(),
        scheduleId: session.scheduleId as number,
        courseName: session.courseName ?? "—",
        // ⚠️ `sessionDate` llega FORMATEADA (`DD/MM/YYYY`) para la tabla; el
        // formulario necesita la cruda, que es la que acepta la API.
        sessionDate: session.sessionDateRaw ?? "",
        startTime: session.startTime,
        endTime: session.endTime,
        name: session.name ?? "",
        topic: session.topic ?? "",
        meetLink: session.meetLink ?? "",
        existing: true,
        status: session.status,
      }));

    /*
     * Al ENTRAR se rellena el cronograma completo: lo que se viene a hacer acá es
     * programar las clases del ciclo, y agregarlas de a una cuando las fechas ya
     * las determina el horario es trabajo mecánico.
     *
     * Solo agrega lo que falta, así que un programa ya completo entra igual que
     * antes. No se rellena tras GUARDAR: ahí la recarga solo refleja lo guardado.
     */
    if (prefill && !incomplete.value) {
      for (const schedule of schedules.value) fillSchedule(schedule);
    }

    loadedRows.value = JSON.stringify(rows.value);
    loading.value = false;
  };

  onMounted(() => load(true));
  const reload = () => load(true);

  const onSubmit = async () => {
    if (!rows.value.length || saving.value || incomplete.value) return;

    saving.value = true;
    const sessions = rows.value.map((r) => ({
      schedule_id: r.scheduleId,
      session_date: r.sessionDate,
      start_time: r.startTime,
      end_time: r.endTime,
      name: r.name,
      topic: r.topic || null,
      meet_link: r.meetLink || null,
    }));

    const data = { created: 0, updated: 0, skipped: [] as ClassSessionBulkSkippedDTO[] };
    for (let from = 0; from < sessions.length; from += SAVE_BLOCK) {
      const { data: block, error } = await safeRequest(() =>
        classSessionService.bulkStore({ sessions: sessions.slice(from, from + SAVE_BLOCK) }),
      );
      if (error || !block) {
        saving.value = false;
        // Las filas quedan en pantalla: volver a guardar actualiza, no duplica.
        if (from) {
          toastStore.showToastError({
            summary: "Guardado incompleto",
            detail: `Se guardaron las primeras ${from} sesiones. Vuelve a guardar para enviar el resto.`,
          });
        }
        return;
      }
      data.created += block.created;
      data.updated += block.updated;
      data.skipped.push(...block.skipped);
    }
    saving.value = false;

    const done = [
      data.created ? `${data.created} creada(s)` : "",
      data.updated ? `${data.updated} actualizada(s)` : "",
    ]
      .filter(Boolean)
      .join(" y ");

    /*
     * El servidor responde 200 aunque omita filas. Con el upsert el único motivo
     * es que dos tarjetas compartan horario y fecha; hay que decirlo, o el
     * usuario cree que se guardaron todas.
     */
    if (data.skipped.length) {
      toastStore.showToastError({
        summary: "Algunas sesiones no se guardaron",
        detail: `${done || "Ninguna guardada"}. ${describeSkipped(data.skipped)}`,
      });
    } else {
      toastStore.showToastSuccess({
        summary: "Sesiones guardadas",
        detail: `${done || "Sin cambios"}.`,
      });
    }

    // Se recarga en vez de salir: tras guardar, lo creado pasa a "existente" y
    // la pantalla queda lista para seguir trabajando sin volver a entrar.
    await load();
  };

  return {
    offer,
    rows,
    schedules,
    loading,
    loadFailed,
    reload,
    saving,
    incomplete,
    dirty,
    groups,
    missingTotal,
    submitLabel,
    fillSchedule,
    fillAll,
    onFillCourse,
    addRow,
    removeRow,
    takenDatesFor,
    onSubmit,
  };
}
