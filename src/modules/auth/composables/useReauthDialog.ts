import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useCountdown } from "./useCountdown";
import { storeToRefs } from "pinia";
import { safeRequest } from "@/shared/utils/request";
import { useReauthStore } from "@/shared/stores/useReauthStore";
import mfaService from "../services/mfa.service";

const SEND_FAILED =
  "No pudimos enviar el código. Espera un momento e inténtalo de nuevo.";

/**
 * Lógica del diálogo global de reconfirmación: contraseña y, si la cuenta tiene
 * doble factor, el código del correo (o uno de recuperación). La contraseña y el
 * código solo viven aquí y se borran al cerrar; al terminar el store recibe el
 * token de un solo uso con el que se reintenta la acción.
 */
export const useReauthDialog = () => {
  const store = useReauthStore();
  const { visible, mfa } = storeToRefs(store);

  const step = ref<"password" | "code">("password");
  const password = ref("");
  const code = ref("");
  const useRecovery = ref(false);
  const needsCode = ref(false);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const { secondsLeft, start: startCountdown, reset: stopTimer } = useCountdown();

  /**
   * Número de apertura en curso. Una respuesta que llega cuando el diálogo ya se
   * cerró (o se reabrió para otra acción) se descarta: sin esto un token tardío
   * se entregaría a la petición equivocada.
   */
  let generation = 0;
  const stale = (seen: number) => seen !== generation || !visible.value;

  /** El API respondió 401: la sesión venció y el interceptor ya redirige al login. */
  const sessionLost = (httpCode?: number) => {
    if (httpCode !== 401) return false;
    store.settle(null);
    return true;
  };

  const reset = () => {
    stopTimer();
    step.value = "password";
    password.value = code.value = "";
    useRecovery.value = false;
    needsCode.value = mfa.value;
    loading.value = false;
    error.value = null;
  };

  // Cada apertura empieza limpia (aunque se reabra al instante para otra acción).
  watch(
    () => store.openings,
    () => {
      generation += 1;
      reset();
    },
  );
  // Al cerrar no queda nada en memoria.
  watch(visible, (open) => {
    if (open) return;
    generation += 1;
    stopTimer();
    password.value = code.value = "";
    loading.value = false;
  });
  onBeforeUnmount(() => {
    generation += 1;
  });

  const steps = computed(() =>
    needsCode.value ? ["Contraseña", "Código"] : ["Contraseña"],
  );
  const stepIndex = computed(() => (step.value === "password" ? 0 : 1));

  /** Verifica la contraseña. Pasa solo al código, o termina si no hay doble factor. */
  const checkPassword = async () => {
    if (!password.value) {
      error.value = "Ingresa tu contraseña.";
      return;
    }
    if (loading.value) return;
    const seen = generation;
    loading.value = true;
    error.value = null;
    const { data, error: failure } = await safeRequest(
      () => mfaService.reauth(password.value),
      { showAlert: false },
    );
    if (stale(seen)) return;
    loading.value = false;

    if (failure || !data) {
      if (sessionLost(failure?.httpCode)) return;
      error.value = failure?.message || SEND_FAILED;
      return;
    }
    if (data.token) {
      store.settle(data.token);
      return;
    }
    needsCode.value = true;
    step.value = "code";
    code.value = "";
    startCountdown(data.resend_in);
  };

  const checkCode = async () => {
    if (loading.value) return;
    const value = code.value.trim();
    if (!value) {
      error.value = "Ingresa el código.";
      return;
    }
    const seen = generation;
    loading.value = true;
    error.value = null;
    const { data, error: failure } = await safeRequest(
      () => mfaService.reauthVerify(value),
      { showAlert: false },
    );
    if (stale(seen)) return;
    loading.value = false;

    if (failure || !data?.token) {
      if (sessionLost(failure?.httpCode)) return;
      error.value = failure?.message || "El código no es correcto.";
      // Sin respuesta del servidor (sin red) se conserva el código para reintentar.
      if (failure?.httpCode !== 0) code.value = "";
      return;
    }
    store.settle(data.token);
  };

  const submit = () =>
    step.value === "password" ? checkPassword() : checkCode();

  /** Pide otro código: el API ya verifica de nuevo la contraseña y respeta la espera. */
  const resend = async () => {
    if (secondsLeft.value > 0 || loading.value) return;
    const seen = generation;
    loading.value = true;
    error.value = null;
    const { data, error: failure } = await safeRequest(
      () => mfaService.reauth(password.value),
      { showAlert: false },
    );
    if (stale(seen)) return;
    loading.value = false;
    if (failure || !data) {
      if (sessionLost(failure?.httpCode)) return;
      error.value = failure?.message || SEND_FAILED;
      return;
    }
    code.value = "";
    startCountdown(data.resend_in);
  };

  const toggleRecovery = () => {
    useRecovery.value = !useRecovery.value;
    code.value = "";
    error.value = null;
  };

  const back = () => {
    if (loading.value) return;
    stopTimer();
    step.value = "password";
    code.value = "";
    error.value = null;
  };

  const cancel = () => store.settle(null);

  return {
    visible,
    step,
    steps,
    stepIndex,
    password,
    code,
    useRecovery,
    loading,
    error,
    secondsLeft,
    submit,
    resend,
    toggleRecovery,
    back,
    cancel,
  };
};
