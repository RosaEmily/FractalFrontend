import { ref, type Ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { ErrorCode } from "@/shared/constants/error-code";
import { useCountdown } from "./useCountdown";
import mfaService from "../services/mfa.service";
import type { MfaChallenge } from "../models/mfa.model";
import type { AuthResponse } from "../models/auth.model";
import { FACTOR_RECOVERY } from "../models/mfa.model";

const RESEND_FAILED =
  "No pudimos reenviar el código. Espera un momento e inténtalo de nuevo.";

const NETWORK_FAILED = "No pudimos conectar con el servidor.";
const RETRY_HINT = "Tu código se conservó: pulsa «Verificar y entrar» para reintentar.";

/**
 * Paso 2 del login: código del correo (o de recuperación), reenvío con cuenta
 * regresiva y avance cuando hay más de un factor.
 *
 * - `onSession` se llama cuando el backend ya abrió la sesión.
 * - `onExpired` cuando el desafío venció y hay que volver a la contraseña.
 */
export const useMfaStep = (
  challenge: Ref<MfaChallenge>,
  handlers: {
    onSession: (session: AuthResponse) => Promise<void>;
    onExpired: (message: string) => void;
  },
) => {
  const code = ref("");
  const useRecovery = ref(false);
  const loading = ref(false);
  const resending = ref(false);
  const error = ref<string | null>(null);
  const info = ref<string | null>(null);
  const { secondsLeft, start: startCountdown } = useCountdown();

  startCountdown(challenge.value.resend_in);

  const toggleRecovery = () => {
    useRecovery.value = !useRecovery.value;
    code.value = "";
    error.value = null;
    info.value = null;
  };

  const submit = async () => {
    if (loading.value) return;
    const value = code.value.trim();
    if (!value) {
      error.value = "Ingresa el código.";
      return;
    }

    loading.value = true;
    error.value = null;
    info.value = null;
    const { data, error: failure } = await safeRequest(
      () =>
        mfaService.verify({
          challenge_id: challenge.value.challenge_id,
          code: value,
          type: useRecovery.value ? FACTOR_RECOVERY : undefined,
        }),
      { showAlert: false },
    );
    loading.value = false;

    if (failure) {
      if (failure.code === ErrorCode.MFA_CHALLENGE_EXPIRED) {
        handlers.onExpired(failure.message ?? "");
        return;
      }
      // Sin respuesta del servidor (sin red) el código pudo ser bueno: se conserva y se invita a reintentar.
      if (failure.httpCode === 0) {
        error.value = `${failure.message ?? NETWORK_FAILED} ${RETRY_HINT}`;
        return;
      }
      error.value = failure.message ?? "El código no es correcto.";
      code.value = "";
      return;
    }

    if (data?.kind === "mfa") {
      // Quedan factores por cumplir: se muestra el siguiente.
      challenge.value = data.challenge;
      code.value = "";
      startCountdown(data.challenge.resend_in);
      return;
    }

    if (data?.kind === "session") {
      loading.value = true;
      await handlers.onSession(data.session);
      loading.value = false;
    }
  };

  const resend = async () => {
    if (secondsLeft.value > 0 || resending.value) return;
    resending.value = true;
    error.value = null;
    const { data, error: failure } = await safeRequest(
      () => mfaService.resend(challenge.value.challenge_id),
      { showAlert: false },
    );
    resending.value = false;

    if (failure) {
      if (failure.code === ErrorCode.MFA_CHALLENGE_EXPIRED) {
        handlers.onExpired(failure.message ?? "");
        return;
      }
      error.value = failure.message || RESEND_FAILED;
      return;
    }

    info.value = "Te enviamos un código nuevo.";
    code.value = "";
    startCountdown(data?.resend_in ?? challenge.value.resend_in);
  };

  return {
    code,
    useRecovery,
    loading,
    resending,
    error,
    info,
    secondsLeft,
    toggleRecovery,
    submit,
    resend,
  };
};
