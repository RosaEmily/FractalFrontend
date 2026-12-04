import { ref, type Ref } from "vue";
import type { OfferCourseItem, OfferSchedule } from "../models/offer.model";
import {
  DURATION_PRESETS,
  copyScheduleToNextDay,
  emptySchedule,
  scheduleDuration,
  setScheduleDuration,
} from "../utils/offer-form";

/**
 * Lógica de `OfferCoursesField.vue`: altas/bajas de cursos y horarios, fechas
 * del curso, duración "Otra" y copia del link de videoconferencia.
 */
export function useOfferCoursesField(
  model: Ref<OfferCourseItem[]>,
  withDuration: () => boolean,
  recalc: () => void,
) {
  /** Fechas elegidas a mano: dejan de recalcularse y los siguientes siguen desde acá. */
  const setRange = (item: OfferCourseItem, value: unknown) => {
    const range = Array.isArray(value) ? (value as (string | null)[]) : [];
    item.startDate = range[0] ?? null;
    item.endDate = range[1] ?? null;
    if (withDuration()) {
      item.datesEdited = true;
      recalc();
    }
  };

  const recalcDates = (item: OfferCourseItem) => {
    item.datesEdited = false;
    recalc();
  };

  const setDuration = (
    item: OfferCourseItem,
    patch: Partial<Pick<OfferCourseItem, "durationValue" | "durationUnit">>,
  ) => {
    Object.assign(item, patch);
    recalc();
  };

  const patchCourse = (item: OfferCourseItem, patch: Partial<OfferCourseItem>) => {
    Object.assign(item, patch);
  };

  const addCourse = () => {
    model.value = [
      ...model.value,
      {
        courseId: null,
        name: "",
        teacherId: null,
        startDate: null,
        endDate: null,
        meetLink: null,
        schedules: [emptySchedule()],
      },
    ];
  };

  const removeCourse = (index: number) => {
    model.value = model.value.filter((_, i) => i !== index);
  };

  const addSchedule = (item: OfferCourseItem) => {
    // La duración del primer horario se propone en los siguientes.
    const duration = item.schedules[0] ? scheduleDuration(item.schedules[0]) : null;
    item.schedules.push({ ...emptySchedule(), durationMin: duration });
  };

  const copySchedule = (item: OfferCourseItem, schedule: OfferSchedule) => {
    item.schedules.push(copyScheduleToNextDay(item.schedules, schedule));
    recalc();
  };

  const removeSchedule = (item: OfferCourseItem, scheduleIndex: number) => {
    item.schedules.splice(scheduleIndex, 1);
    recalc();
  };

  const setDay = (schedule: OfferSchedule, day: unknown) => {
    schedule.dayOfWeek = String(day ?? "");
    // El inicio del curso se ajusta a su primer día de horario.
    recalc();
  };

  /*
   * "Otra" duración: se abre un campo en minutos. Queda abierto también cuando
   * la duración vigente no es una de las rápidas (p. ej. 1 h 10 al editar el fin).
   */
  const customOpen = ref(new Set<OfferSchedule>());
  const isCustom = (schedule: OfferSchedule) => {
    const duration = scheduleDuration(schedule);
    return (
      customOpen.value.has(schedule) ||
      (!!duration && !DURATION_PRESETS.includes(duration))
    );
  };
  const openCustom = (schedule: OfferSchedule) => {
    customOpen.value = new Set(customOpen.value).add(schedule);
  };
  const pickPreset = (schedule: OfferSchedule, minutes: number) => {
    const next = new Set(customOpen.value);
    next.delete(schedule);
    customOpen.value = next;
    setScheduleDuration(schedule, minutes);
  };

  /*
   * El link puede ser distinto por curso: copiar llena SOLO los vacíos y avisa
   * cuántos se respetaron por tener uno propio.
   */
  const linkNotice = ref<string | null>(null);
  const copyLinkToAll = (source: OfferCourseItem) => {
    let kept = 0;
    for (const item of model.value) {
      if (item === source) continue;
      if (!item.meetLink) item.meetLink = source.meetLink;
      else if (item.meetLink !== source.meetLink) kept++;
    }
    linkNotice.value = kept
      ? `Copiado a los cursos sin link. ${kept} ${kept === 1 ? "curso conserva su propio link" : "cursos conservan su propio link"}.`
      : "Copiado a todos los cursos.";
  };

  return {
    setRange,
    recalcDates,
    setDuration,
    patchCourse,
    addCourse,
    removeCourse,
    addSchedule,
    copySchedule,
    removeSchedule,
    setDay,
    isCustom,
    openCustom,
    pickPreset,
    linkNotice,
    copyLinkToAll,
  };
}
