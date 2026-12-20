import { computed, ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useCountdown } from "./useCountdown";
import mfaService from "../services/mfa.service";

const SEND_FAILED =
  "No pudimos enviar el código. Espera un momento e inténtalo de nuevo.";

/**
 * Asistente para ACTIVAR la verificación en dos pasos, dentro de la tarjeta:
 *  1) contraseña, que el API verifica ANTES de mandar ningún código;
 *  2) el código de 6 dígitos que llegó al correo;
 *  3) los códigos de recuperación, que se ven una única vez.
 */
export const useTwoFactorSetup = () => {
  const step = ref<"password" | "code" | "codes">("password");
  const password = ref("");
  const code = ref("");
  const loading = ref(false);
  const error = ref<string | null>(null);
  const { secondsLeft, start: startCountdown, reset: stopTimer } = useCountdown();
  const recoveryCodes = ref<string[]>([]);

  const stepIndex = computed(() =>
    step.value === "password" ? 0 : step.value === "code" ? 1 : 2,
  );

  /** Verifica la contraseña y manda (o reenvía) el código; luego pasa al paso 2. */
  const send = async () => {
    if (loading.value || secondsLeft.value > 0) return;
    if (!password.value) {
      error.value = "Ingresa tu contraseña.";
      return;
    }
    loading.value = true;
    error.value = null;
    const { data, error: failure } = await safeRequest(
      () => mfaService.enableOtpEmail(password.value),
      { showAlert: false },
    );
    loading.value = false;

    if (failure || !data) {
      error.value = failure?.message || SEND_FAILED;
      return;
    }
    step.value = "code";
    code.value = "";
    startCountdown(data.resend_in);
  };

  const confirm = async () => {
    if (loading.value) return;
    const value = code.value.trim();
    if (!value) {
      error.value = "Ingresa el código.";
      return;
    }
    loading.value = true;
    error.value = null;
    const { data, error: failure } = await safeRequest(
      () =>
        mfaService.confirmOtpEmail({ password: password.value, code: value }),
      { showAlert: false },
    );
    loading.value = false;

    if (failure || !data) {
      error.value = failure?.message || "El código no es correcto.";
      code.value = "";
      return;
    }
    recoveryCodes.value = data.recovery_codes ?? [];
    // La contraseña ya no hace falta: no se conserva ni un segundo más.
    password.value = code.value = "";
    stopTimer();
    step.value = "codes";
  };

  const submit = () => (step.value === "password" ? send() : confirm());

  /** Vuelve al paso de la contraseña (para corregirla o cambiar de idea). */
  const back = () => {
    stopTimer();
    step.value = "password";
    code.value = "";
    error.value = null;
  };

  return {
    step,
    stepIndex,
    password,
    code,
    loading,
    error,
    secondsLeft,
    recoveryCodes,
    submit,
    send,
    back,
  };
};
