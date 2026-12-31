<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { InputTextCore } from "@/shared/components";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import { formatDuration } from "@/shared/utils/format";
import "./captcha.css";

/**
 * Captcha propio: la imagen la genera el API. Cada imagen sirve para un solo
 * intento y vence a los 90 s; el padre vuelve a pedir otra tras cada envío
 * (`refresh`) y este campo la renueva solo poco antes de que venza.
 */
const props = defineProps<{
  image: string | null;
  loading: boolean;
  failed: boolean;
  /** Mensaje de error del campo. */
  error?: string | null;
}>();

/**
 * La vida de la imagen la define el API (`CAPTCHA_TTL`) y llega por
 * `auth/security-config`; se renueva con este margen de antelación. Con
 * `CAPTCHA_ENABLED=false` el campo no se pinta.
 */
const RENEW_MARGIN_SECONDS = 5;
const MIN_RENEW_SECONDS = 5;
const config = useSecurityConfigStore();
const renewAfter = computed(() =>
  Math.max(MIN_RENEW_SECONDS, config.captchaTtl - RENEW_MARGIN_SECONDS),
);

/** Trazos del captcha único (maqueta): escudo, recargar, reloj y sin imagen. */
const ICONS = {
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",
  reload: "M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5",
  sand: "M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9",
  off: "M3 5h18v14H3zM3 16l5-5 4 4M4 3l16 18",
};

const answer = defineModel<string>("answer", { default: "" });
const emit = defineEmits<{ refresh: [] }>();

/** Solo letras y números, en mayúsculas: lo que dibuja el API. */
const clean = (value: string) => value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
const typed = computed({
  get: () => answer.value,
  set: (value: string) => {
    answer.value = clean(value);
  },
});
/** El control nativo conserva lo tecleado si el valor limpio no cambia: se corrige aquí. */
const onInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  input.value = clean(input.value);
};

/** `load` pide imagen, `fail` no llegó, `ok` la hay. */
const state = computed(() => {
  if (props.loading || (!props.image && !props.failed)) return "load";
  return props.failed ? "fail" : "ok";
});

/** Segundos que faltan para que se renueve la imagen (se muestra al usuario). */
const remaining = ref(renewAfter.value);
let ticker: ReturnType<typeof setInterval> | undefined;

const stop = () => clearInterval(ticker);

const restart = () => {
  stop();
  remaining.value = renewAfter.value;
  if (!props.image) return;
  ticker = setInterval(() => {
    remaining.value -= 1;
    if (remaining.value <= 0) {
      stop();
      emit("refresh");
    }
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
  <div
    v-if="config.captchaEnabled"
    class="cap"
    :class="{ low: state === 'ok' && remaining <= 15 }"
    :data-s="state"
  >
    <header>
      <b>
        <i><svg class="cap-ico" viewBox="0 0 24 24" aria-hidden="true"><path :d="ICONS.shield" /></svg></i>
        Verificación de seguridad
      </b>
      <button type="button" class="cap-re" :disabled="loading" @click="emit('refresh')">
        <svg class="cap-ico" viewBox="0 0 24 24" aria-hidden="true"><path :d="ICONS.reload" /></svg>
        Otra imagen
      </button>
    </header>

    <div class="cap-body">
      <div class="cap-shot">
        <div class="cap-img">
          <span class="cap-view">
            <small v-if="state === 'load'" class="adm-skeleton" role="status">Cargando imagen…</small>
            <small v-else-if="state === 'fail'" role="alert">
              <svg class="cap-ico" viewBox="0 0 24 24" aria-hidden="true"><path :d="ICONS.off" /></svg>
              No pudimos cargar la imagen.
            </small>
            <img
              v-else
              :src="image ?? ''"
              alt="Código de verificación: letras y números en una imagen"
            />
          </span>
          <!-- Barra que se vacía durante la vida de la imagen; reinicia con cada una. -->
          <span
            v-if="state === 'ok'"
            :key="image ?? ''"
            class="adm-captcha-timer"
            :style="{ '--adm-captcha-ttl': `${renewAfter}s` }"
            aria-hidden="true"
          />
        </div>
        <p class="cap-note">
          <svg class="cap-ico" viewBox="0 0 24 24" aria-hidden="true"><path :d="ICONS.sand" /></svg>
          <span>
            <span v-if="state === 'ok'">Cambia en <strong role="timer">{{ formatDuration(remaining) }}</strong> · </span>
            Letras y números, sin distinguir mayúsculas.
          </span>
        </p>
      </div>

      <InputTextCore
        v-model="typed"
        class="adm-captcha-input cap-field"
        name="captcha"
        label="Escribe el código de la imagen"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        placeholder="••••••"
        :maxlength="6"
        :invalid="!!error"
        :message-error="error"
        @input="onInput"
      />
    </div>
  </div>
</template>
