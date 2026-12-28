<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import CkIcon from "./CkIcon.vue";

/**
 * Captcha propio con el aspecto de la maqueta. Cada imagen sirve para un intento
 * y se renueva sola poco antes de vencer (misma regla que `CaptchaFieldUi`).
 */
const props = defineProps<{ image: string | null; loading: boolean; failed: boolean; error?: string | null }>();
const answer = defineModel<string>("answer", { default: "" });
const emit = defineEmits<{ refresh: [] }>();

const RENEW_MARGIN_SECONDS = 5;
const config = useSecurityConfigStore();
const renewAfter = computed(() => Math.max(RENEW_MARGIN_SECONDS, config.captchaTtl - RENEW_MARGIN_SECONDS));

const typed = computed({
  get: () => answer.value,
  set: (value: string) => (answer.value = value.replace(/[^A-Za-z0-9]/g, "").toUpperCase()),
});

const remaining = ref(0);
let ticker: ReturnType<typeof setInterval> | undefined;
const stop = () => clearInterval(ticker);
const restart = () => {
  stop();
  remaining.value = renewAfter.value;
  if (!props.image) return;
  ticker = setInterval(() => {
    remaining.value -= 1;
    if (remaining.value > 0) return;
    stop();
    emit("refresh");
  }, 1000);
};
watch(() => props.image, restart);

onMounted(async () => {
  await config.ensureLoaded();
  if (!config.captchaEnabled) return;
  if (!props.image) emit("refresh");
  else restart();
});
onBeforeUnmount(stop);
</script>

<template>
  <div v-if="config.captchaEnabled" class="cp-card cp-cap">
    <header>
      <b><CkIcon name="shield" /> Verificación de seguridad</b>
      <button type="button" :disabled="loading" @click="emit('refresh')"><CkIcon name="re" /> Otra imagen</button>
    </header>
    <div class="img">
      <small v-if="loading || (!image && !failed)" role="status">Cargando imagen…</small>
      <small v-else-if="failed" role="alert">No se pudo cargar la imagen</small>
      <img v-else :key="image ?? ''" :src="image ?? ''" alt="Código de verificación: letras y números en una imagen" />
    </div>
    <p class="soft">
      <template v-if="image && !loading && !failed">
        Cambia en <strong role="timer">{{ remaining }} s</strong> ·
      </template>
      Letras y números, sin distinguir mayúsculas.
    </p>
    <label for="cp-captcha">Escribe el código de la imagen</label>
    <input
      id="cp-captcha"
      v-model="typed"
      maxlength="6"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      placeholder="••••••"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? 'cp-captcha-error' : undefined"
    />
    <p v-if="error" id="cp-captcha-error" class="err" role="alert">{{ error }}</p>
  </div>
</template>
