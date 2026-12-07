import { onBeforeUnmount, ref, watch, type Ref } from "vue";

import offerService from "../services/offer.service";
import { OfferPlanAdapter } from "../adapters/offer-plan.adapter";
import type { OfferCourseItem } from "../models/offer.model";
import type { OfferPlan } from "../models/offer-plan.model";

/** Espera tras la última edición antes de pedir el resumen a la API. */
const SUMMARY_DEBOUNCE_MS = 350;

/**
 * Calendario del programa calculado por la API (`offers/actions/plan-dates`).
 *
 * - `recalc()` pide las fechas en cascada, las vuelca en las filas y devuelve
 *   el plan (con la matrícula sugerida).
 * - Al editar horarios, fechas o docentes se refresca solo el RESUMEN, con
 *   debounce, sin tocar las fechas puestas.
 * El front no calcula nada: solo envía lo escrito y pinta la respuesta.
 */
export function useOfferPlan(options: {
  items: Ref<OfferCourseItem[]>;
  classStart: Ref<string | null>;
  sequential: Ref<boolean>;
  daysBefore: Ref<number>;
}) {
  const plan = ref<OfferPlan | null>(null);
  const planning = ref(false);

  let seq = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let recalcing = false;
  let lastSignature = "";

  const body = (keepDates: boolean) =>
    OfferPlanAdapter.body(options.items.value, {
      classStart: options.classStart.value,
      sequential: options.sequential.value,
      daysBefore: options.daysBefore.value || 0,
      keepDates,
    });

  const request = async (keepDates: boolean): Promise<OfferPlan | null> => {
    const id = ++seq;
    planning.value = true;
    try {
      const result = await offerService.planDates(body(keepDates));
      // Una respuesta vieja no pisa a la más reciente.
      return id === seq ? result : null;
    } catch {
      // Cancelada o sin red: se conserva el último plan; el guardado valida igual.
      return null;
    } finally {
      if (id === seq) planning.value = false;
    }
  };

  const recalc = async (): Promise<OfferPlan | null> => {
    clearTimeout(timer);
    if (!options.items.value.length) {
      plan.value = null;
      return null;
    }
    recalcing = true;
    const result = await request(false);
    recalcing = false;
    if (!result) return null;

    options.items.value.forEach((item, index) => {
      item.startDate = result.dates[index]?.startDate ?? null;
      item.endDate = result.dates[index]?.endDate ?? null;
    });
    plan.value = result;
    // Con las fechas ya aplicadas, el siguiente resumen sería idéntico: se omite.
    lastSignature = JSON.stringify(body(true));
    return result;
  };

  /** Resumen de lo que hay en pantalla (fechas conservadas). */
  const refreshSummary = async (): Promise<void> => {
    if (recalcing) return;
    if (!options.items.value.length) {
      plan.value = null;
      return;
    }
    const signature = JSON.stringify(body(true));
    if (signature === lastSignature) return;
    lastSignature = signature;
    const result = await request(true);
    if (result && !recalcing) plan.value = result;
  };

  watch(
    [options.items, options.classStart, options.sequential, options.daysBefore],
    () => {
      clearTimeout(timer);
      timer = setTimeout(refreshSummary, SUMMARY_DEBOUNCE_MS);
    },
    { deep: true },
  );

  onBeforeUnmount(() => clearTimeout(timer));

  return { plan, planning, recalc, refreshSummary };
}
