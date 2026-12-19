import { defineStore } from "pinia";
import { computed, ref } from "vue";
import type {
  CartLine,
  CartProblem,
  CartTotals,
} from "../models/checkout.model";
import { checkoutService } from "../services/checkout.service";
import { hasSession } from "@/shared/utils/session";

const STORAGE_KEY = "fractal.cart";

/**
 * Carrito de compra.
 *
 * Vive en el cliente y se persiste en `localStorage`, pero **solo guarda ids**:
 * el visitante puede no tener sesión cuando agrega el primer programa, así que
 * no hay dónde guardarlo en el servidor todavía. Al pagar, el backend revalida
 * todo — el carrito es una intención, no una reserva.
 *
 * ⚠️ **Nada se calcula ni se copia acá.** Líneas (nombre, precio, imagen, tipo),
 * totales, IGV y problemas los devuelve `checkout/validate` (o `checkout/preview`
 * sin sesión). Mientras responde, la interfaz pinta un esqueleto: no hay un
 * importe local de respaldo que pueda contradecir lo que se cobra.
 */
export const useCartStore = defineStore("cart", () => {
  const ids = ref<number[]>(readStorage());
  const lines = ref<CartLine[]>([]);
  const problems = ref<CartProblem[]>([]);
  const totals = ref<CartTotals | null>(null);
  const validating = ref(false);
  /** La última validación no llegó al servidor: no hay totales fiables y no se debe poder pagar. */
  const validateFailed = ref(false);
  /** Moneda configurada del carrito: la de sus líneas (una matrícula no mezcla monedas). */
  const currency = computed(() => lines.value[0]?.currency ?? null);
  let validateRequestId = 0;

  /** Acepta también el formato anterior (objetos con `offerId`). */
  function readStorage(): number[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      const found = parsed
        .map((entry) =>
          typeof entry === "number" ? entry : Number(entry?.offerId),
        )
        .filter((id) => Number.isInteger(id) && id > 0);
      return [...new Set(found)];
    } catch {
      // Un carrito corrupto no debe romper la landing entera.
      return [];
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids.value));
    } catch {
      // Modo incógnito o cuota llena: el carrito sigue vivo en memoria.
    }
  }

  const offerIds = computed(() => ids.value);
  const count = computed(() => ids.value.length);
  const isEmpty = computed(() => ids.value.length === 0);

  /**
   * Asegura que haya totales para pintar.
   *
   * Cada paso del checkout es una URL propia y recargable, así que el store
   * puede montarse sin haber pasado por el carrito. Se revalida una sola vez;
   * llamarlo de nuevo con totales ya cargados no repite la petición.
   */
  async function ensureValidated(): Promise<void> {
    if (isEmpty.value || totals.value || validating.value) return;
    await validate();
  }

  const has = (offerId: number) => ids.value.includes(offerId);

  /** Problema que afecta a una línea concreta, para marcarla en la lista. */
  const problemOf = (offerId: number) =>
    problems.value.find((p) => p.offer_id === offerId) ?? null;

  /** Problemas que no son de una línea (moneda mixta, por ejemplo). */
  const globalProblems = computed(() =>
    problems.value.filter((p) => p.offer_id === null),
  );

  function add(offerId: number) {
    // Sin cantidades: un programa entra una vez. Matricularse dos veces en la
    // misma cohorte no significa nada, y el backend lo rechaza igual.
    if (has(offerId)) return;

    ids.value.push(offerId);
    // Los totales y líneas del servidor eran de OTRO carrito: se vuelven a pedir.
    totals.value = null;
    persist();
  }

  function remove(offerId: number) {
    ids.value = ids.value.filter((id) => id !== offerId);
    lines.value = lines.value.filter((l) => l.offerId !== offerId);
    problems.value = problems.value.filter((p) => p.offer_id !== offerId);
    totals.value = null;
    persist();
  }

  function clear() {
    ids.value = [];
    lines.value = [];
    problems.value = [];
    totals.value = null;
    persist();
  }

  /**
   * Revalida contra el servidor. Devuelve si el carrito se puede comprar.
   *
   * Se llama al entrar al checkout y antes de pagar: entre una cosa y otra el
   * cupo puede llenarse o el precio cambiar.
   */
  async function validate(): Promise<boolean> {
    if (isEmpty.value) {
      lines.value = [];
      problems.value = [];
      totals.value = null;
      return false;
    }

    validating.value = true;
    validateFailed.value = false;
    const requestId = ++validateRequestId;
    try {
      const result = await checkoutService.validate(
        ids.value,
        hasSession("classroom"),
      );
      // Una respuesta vieja no pisa la del carrito más reciente.
      if (requestId !== validateRequestId) return result?.valid ?? false;
      lines.value = result?.lines ?? [];
      problems.value = result?.problems ?? [];
      totals.value = result?.totals ?? null;
      return result?.valid ?? false;
    } catch {
      // Una validación más nueva reemplazó a esta (la vieja se cancela): no es un fallo.
      if (requestId !== validateRequestId) return false;
      validateFailed.value = true;
      return false;
    } finally {
      if (requestId === validateRequestId) validating.value = false;
    }
  }

  return {
    ids,
    lines,
    problems,
    totals,
    currency,
    validating,
    validateFailed,
    offerIds,
    count,
    isEmpty,
    globalProblems,
    has,
    problemOf,
    add,
    remove,
    clear,
    validate,
    ensureValidated,
  };
});
