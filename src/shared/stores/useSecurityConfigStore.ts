import { defineStore } from "pinia";
import { computed, ref } from "vue";
import securityConfigService from "@/shared/services/security-config.service";
import { safeRequest } from "@/shared/utils/request";

/** Vigencia por defecto de la imagen si el API no responde (`CAPTCHA_TTL`). */
const DEFAULT_CAPTCHA_TTL = 90;
/** Valores por defecto de la API mientras no responda (`MFA_OTP_TTL`, `MFA_RESET_TTL`, `MFA_RESET_COOLDOWN`). */
const DEFAULT_OTP_TTL = 300;
const DEFAULT_RESET_TTL = 1800;
const DEFAULT_RESET_COOLDOWN = 60;

/**
 * Qué controles de seguridad están activos (`CAPTCHA_ENABLED`, `MFA_ENABLED`).
 * Se pide una sola vez. Si la consulta falla se asume todo ACTIVO: ante la duda
 * se muestra el control, y el API sigue siendo quien decide.
 */
export const useSecurityConfigStore = defineStore("security-config", () => {
  const captchaEnabled = ref(true);
  const captchaTtl = ref(DEFAULT_CAPTCHA_TTL);
  const mfaEnabled = ref(true);
  /** La consulta ya terminó (bien o mal): antes de eso `mfaEnabled` es solo el valor por defecto. */
  const settled = ref(false);
  const otpTtl = ref(DEFAULT_OTP_TTL);
  const resetTtl = ref(DEFAULT_RESET_TTL);
  const resetCooldown = ref(DEFAULT_RESET_COOLDOWN);

  let pending: Promise<void> | null = null;

  const load = async () => {
    const { data } = await safeRequest(() => securityConfigService.get(), {
      showAlert: false,
    });
    settled.value = true;
    if (!data) {
      pending = null; // reintenta en el próximo uso
      return;
    }
    captchaEnabled.value = data.captcha.enabled;
    captchaTtl.value = data.captcha.ttl;
    mfaEnabled.value = data.mfa.enabled;
    otpTtl.value = data.mfa.otp_ttl ?? DEFAULT_OTP_TTL;
    resetTtl.value = data.mfa.reset_ttl ?? DEFAULT_RESET_TTL;
    resetCooldown.value = data.mfa.reset_cooldown ?? DEFAULT_RESET_COOLDOWN;
  };

  /** Mostrar controles de 2FA: ya se sabe la config (o falló y se asume activo). Evita el parpadeo con MFA apagado. */
  const showMfa = computed(() => settled.value && mfaEnabled.value);

  /** Carga la configuración una vez; las llamadas simultáneas comparten la petición. */
  const ensureLoaded = () => (pending ??= load());

  return {
    captchaEnabled,
    captchaTtl,
    mfaEnabled,
    settled,
    showMfa,
    otpTtl,
    resetTtl,
    resetCooldown,
    ensureLoaded,
  };
});
