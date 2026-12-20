import { computed, ref } from "vue";
import captchaService from "@/shared/services/captcha.service";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import { safeRequest } from "@/shared/utils/request";

/**
 * Captcha propio: la imagen y su token vienen de `auth/captcha`. Cada token
 * sirve UNA vez, así que tras cualquier intento (bueno o malo) hay que pedir
 * otro con `load()`. Con `CAPTCHA_ENABLED=false` no pide nada y `filled` es
 * siempre verdadero.
 */
export const useCaptcha = () => {
  const image = ref<string | null>(null);
  const token = ref("");
  const answer = ref("");
  const loading = ref(false);
  const failed = ref(false);
  const config = useSecurityConfigStore();

  /** El formulario puede enviarse: el captcha está apagado o ya tiene respuesta. */
  const filled = computed(
    () => !config.captchaEnabled || !!answer.value.trim(),
  );

  const load = async () => {
    // El guard va ANTES de cualquier `await`: el campo y la página piden la imagen al montar.
    if (loading.value) return;
    loading.value = true;
    // `finally`: si algo lanza, `loading` no puede quedar en true (bloquearía todo refresco).
    try {
      await config.ensureLoaded();
      if (!config.captchaEnabled) return;
      failed.value = false;
      answer.value = "";
      const { data } = await safeRequest(() => captchaService.get(), {
        showAlert: false,
      });
      if (!data) {
        failed.value = true;
        image.value = null;
        token.value = "";
        return;
      }
      image.value = data.image;
      token.value = data.captcha_token;
    } finally {
      loading.value = false;
    }
  };

  const enabled = computed(() => config.captchaEnabled);

  /** Campos para el cuerpo de la petición: vacío si el captcha está apagado. */
  const payload = (): { captcha_token?: string; captcha_answer?: string } =>
    config.captchaEnabled
      ? { captcha_token: token.value, captcha_answer: answer.value }
      : {};

  return { image, token, answer, loading, failed, enabled, filled, payload, load };
};
