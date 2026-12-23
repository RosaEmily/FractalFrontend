import { computed, onBeforeUnmount, onMounted, ref } from "vue";

/** Esperas de los reintentos automáticos; después solo queda el botón. */
const RETRY_DELAYS_MS = [5_000, 15_000, 30_000];
/** Cuánto se muestra "Conexión restablecida". */
const RESTORED_MS = 3_000;

type Reload = () => unknown;

const degraded = ref(false);
const restored = ref(false);
const retrying = ref(false);
const secondsLeft = ref(0);
/** Pantallas completas de error a la vista: con una, el aviso flotante sobra. */
const pageStates = ref(0);
const reloads = ref(new Set<Reload>());
let attempt = 0;
let timer: ReturnType<typeof setInterval> | undefined;
let restoredTimer: ReturnType<typeof setTimeout> | undefined;

const stopCountdown = () => {
  clearInterval(timer);
  timer = undefined;
  secondsLeft.value = 0;
};

const schedule = () => {
  if (timer || retrying.value || !reloads.value.size || attempt >= RETRY_DELAYS_MS.length) return;
  secondsLeft.value = RETRY_DELAYS_MS[attempt]! / 1000;
  timer = setInterval(() => {
    secondsLeft.value -= 1;
    if (secondsLeft.value > 0) return;
    stopCountdown();
    attempt += 1;
    void retry();
  }, 1000);
};

/** Vuelve a pedir solo las LECTURAS que las pantallas registraron. */
const retry = async () => {
  if (retrying.value) return;
  stopCountdown();
  retrying.value = true;
  await Promise.allSettled([...reloads.value].map(async (reload) => reload()));
  retrying.value = false;
  if (degraded.value) schedule();
};

/** La API no contestó (sin respuesta, o algo que no es su JSON). */
export const reportServiceFailure = () => {
  // Sin internet ya avisa `OfflineBanner`.
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  clearTimeout(restoredTimer);
  restored.value = false;
  degraded.value = true;
  schedule();
};

export const reportServiceSuccess = () => {
  if (!degraded.value) return;
  stopCountdown();
  attempt = 0;
  degraded.value = false;
  restored.value = true;
  restoredTimer = setTimeout(() => (restored.value = false), RESTORED_MS);
};

/** Registra la recarga de una pantalla mientras esté montada. */
export function useServiceReload(reload: Reload): void {
  onMounted(() => {
    reloads.value.add(reload);
    if (degraded.value) schedule();
  });
  onBeforeUnmount(() => {
    reloads.value.delete(reload);
    if (!reloads.value.size) stopCountdown();
  });
}

export function useServiceStatus() {
  return {
    pageStates,
    degraded,
    restored,
    retrying,
    secondsLeft,
    canRetry: computed(() => reloads.value.size > 0),
    retry,
  };
}
