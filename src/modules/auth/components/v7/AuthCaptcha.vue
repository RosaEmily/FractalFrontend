<script setup lang="ts">
/** Captcha del API: imagen, «otra imagen», campo y cuenta regresiva. */
import { computed } from "vue";
import AuthIcon from "./AuthIcon.vue";
import AuthFieldError from "./AuthFieldError.vue";
import { useCaptchaRenewal } from "../../composables/useCaptchaRenewal";
import { formatDuration } from "@/shared/utils/format";

const props = defineProps<{
  image: string | null;
  loading: boolean;
  failed: boolean;
  error?: string | null;
}>();

const answer = defineModel<string>("answer", { default: "" });
const emit = defineEmits<{ refresh: [] }>();

const { config, renewAfter, remaining } = useCaptchaRenewal(
  () => props.image,
  () => emit("refresh"),
);

/** Solo letras y números, en mayúsculas: lo que dibuja el API. */
const onInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  input.value = input.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  answer.value = input.value;
};

const waiting = computed(() => props.loading || (!props.image && !props.failed));
</script>

<template>
  <div v-if="config.captchaEnabled" class="acc-captcha" data-f="captcha">
    <label for="f-captcha">Código de la imagen</label>
    <div class="acc-cap-img">
      <span id="capimg">
        <small v-if="waiting" class="adm-skeleton" role="status">Cargando imagen…</small>
        <small v-else-if="failed" class="bad" role="alert">No cargó. Pulsa el botón de recargar.</small>
        <img v-else :src="image ?? ''" alt="Código de verificación: letras y números en una imagen" />
      </span>
      <span
        v-if="!waiting && !failed"
        :key="image ?? ''"
        class="adm-captcha-timer"
        :style="{ '--adm-captcha-ttl': `${renewAfter}s` }"
        aria-hidden="true"
      />
    </div>
    <button type="button" class="acc-recap" aria-label="Otra imagen" title="Otra imagen" :disabled="loading" @click="emit('refresh')">
      <AuthIcon name="refresh" />
    </button>
    <input
      id="f-captcha"
      :value="answer"
      name="captcha"
      class="p-inputtext p-component w-full acc-mono"
      :class="{ 'p-invalid': !!error }"
      maxlength="6"
      placeholder="Código"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      :aria-invalid="!!error"
      :aria-describedby="error ? 'e-captcha' : undefined"
      @input="onInput"
    />
    <p class="acc-cap-note">
      <template v-if="image && !loading && !failed">
        La imagen cambia en
        <strong role="timer" :class="{ warn: remaining <= 15 }">{{ formatDuration(remaining) }}</strong>.
      </template>
    </p>
    <AuthFieldError v-if="error" id="e-captcha" :text="error" />
  </div>
</template>
