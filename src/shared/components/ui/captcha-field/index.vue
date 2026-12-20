<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { mdiRefresh, mdiShieldLockOutline, mdiTimerSandEmpty } from "@mdi/js";
import { HeroCore, InputTextCore } from "@/shared/components";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import { formatDuration } from "@/shared/utils/format";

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

const answer = defineModel<string>("answer", { default: "" });
const emit = defineEmits<{ refresh: [] }>();

/** Solo letras y números, en mayúsculas: lo que dibuja el API. */
const typed = computed({
  get: () => answer.value,
  set: (value: string) => {
    answer.value = value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  },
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
    class="rounded-adm-md border border-line bg-surface-page p-3.5"
  >
    <div class="mb-3 flex items-center justify-between gap-2">
      <p
        class="flex items-center gap-2 text-adm-sm font-semibold text-secondary-900"
      >
        <span
          class="inline-flex size-6 items-center justify-center rounded-pill bg-accent-soft text-primary-500"
        >
          <HeroCore :path="mdiShieldLockOutline" class="size-3.5" />
        </span>
        Verificación de seguridad
      </p>
      <button
        type="button"
        class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-pill px-2.5 text-adm-xs font-semibold text-secondary-500 transition-colors hover:bg-accent-soft hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-primary-500 disabled:cursor-wait disabled:opacity-60 max-sm:min-h-11"
        :disabled="loading"
        @click="emit('refresh')"
      >
        <HeroCore
          :path="mdiRefresh"
          class="size-4"
          :class="{ 'animate-spin': loading }"
        />
        Otra imagen
      </button>
    </div>

    <div
      class="relative mx-auto flex aspect-[252/76] w-full max-w-72 items-center justify-center overflow-hidden rounded-adm-sm border border-line bg-surface-paper"
    >
      <span
        v-if="loading || (!image && !failed)"
        class="adm-skeleton absolute inset-0 flex items-center justify-center text-adm-xs text-secondary-500"
        role="status"
      >
        Cargando imagen…
      </span>
      <span
        v-else-if="failed"
        class="px-2 text-center text-adm-xs text-danger-DEFAULT"
        role="alert"
      >
        No pudimos cargar la imagen.
      </span>
      <template v-else>
        <img
          :src="image ?? ''"
          alt="Código de verificación: letras y números en una imagen"
          class="size-full object-contain"
        />
        <!-- Barra que se vacía durante la vida de la imagen; reinicia con cada una. -->
        <span
          :key="image ?? ''"
          class="adm-captcha-timer absolute inset-x-0 bottom-0 h-0.5 bg-primary-500"
          :style="{ '--adm-captcha-ttl': `${renewAfter}s` }"
          aria-hidden="true"
        />
      </template>
    </div>
    <p
      class="mt-2 flex items-center justify-center gap-1.5 text-adm-xs text-secondary-400"
    >
      <HeroCore :path="mdiTimerSandEmpty" class="size-3.5" />
      <span v-if="image && !loading && !failed">
        Cambia en
        <strong
          class="inline-block text-center font-mono font-semibold tabular-nums"
          :class="remaining <= 15 ? 'text-amber-deep' : 'text-secondary-700'"
          role="timer"
        >
          {{ formatDuration(remaining) }}
        </strong>
        · Letras y números, sin distinguir mayúsculas.
      </span>
      <span v-else>Letras y números, sin distinguir mayúsculas.</span>
    </p>

    <InputTextCore
      v-model="typed"
      class="adm-captcha-input mt-3"
      label="Escribe el código de la imagen"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      placeholder="••••••"
      :maxlength="6"
      :invalid="!!error"
      :message-error="error"
    />
  </div>
</template>
