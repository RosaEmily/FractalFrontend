import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";

/** Mismos márgenes que `CaptchaFieldUi`: la imagen se renueva poco antes de vencer. */
const RENEW_MARGIN_SECONDS = 5;
const MIN_RENEW_SECONDS = 5;

export const useCaptchaRenewal = (image: () => string | null, refresh: () => void) => {
  const config = useSecurityConfigStore();
  const renewAfter = computed(() => Math.max(MIN_RENEW_SECONDS, config.captchaTtl - RENEW_MARGIN_SECONDS));
  const remaining = ref(renewAfter.value);
  let ticker: ReturnType<typeof setInterval> | undefined;

  const stop = () => clearInterval(ticker);

  const restart = () => {
    stop();
    remaining.value = renewAfter.value;
    if (!image()) return;
    ticker = setInterval(() => {
      remaining.value -= 1;
      if (remaining.value <= 0) {
        stop();
        refresh();
      }
    }, 1000);
  };

  watch(image, restart);

  onMounted(async () => {
    await config.ensureLoaded();
    if (!config.captchaEnabled) return;
    if (!image()) refresh();
    else restart();
  });

  onBeforeUnmount(stop);

  return { config, renewAfter, remaining };
};
