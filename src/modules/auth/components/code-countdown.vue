<script lang="ts" setup>
import { computed, ref, watch } from "vue";
import { mdiClockOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import { formatDuration } from "@/shared/utils/format";

/**
 * Cuenta regresiva del código enviado por correo: cuánto falta para que venza
 * (y, como la espera para pedir otro es igual a la vigencia, cuándo se puede
 * reenviar). La barra baja con CSS; en el último minuto pasa a ámbar y al
 * vencer a rojo.
 */
const props = defineProps<{ seconds: number; total?: number }>();

/** Sin `total`, la barra se mide contra el mayor valor recibido (lo que mandó la API). */
const peak = ref(props.seconds);
watch(
  () => props.seconds,
  (value) => {
    if (value > peak.value) peak.value = value;
  },
);
const total = computed(() => props.total ?? peak.value);

const expired = computed(() => props.seconds <= 0);
const urgent = computed(() => !expired.value && props.seconds <= 60);

const time = computed(() => formatDuration(props.seconds));
const progress = computed(() =>
  Math.max(0, Math.min(1, props.seconds / (total.value || 1))),
);

const TONES = {
  ok: { text: "text-secondary-500", bar: "bg-success-DEFAULT" },
  urgent: { text: "text-amber-deep", bar: "bg-amber-DEFAULT" },
  expired: { text: "text-danger-deep", bar: "bg-danger-DEFAULT" },
} as const;

const tone = computed(
  () => TONES[expired.value ? "expired" : urgent.value ? "urgent" : "ok"],
);
</script>

<template>
  <div
    role="timer"
    class="w-full max-w-64 text-center text-adm-sm"
    :class="tone.text"
  >
    <p class="flex items-center justify-center gap-1.5">
      <HeroCore :path="mdiClockOutline" class="size-4 shrink-0" />
      <span v-if="expired" class="font-semibold">
        El código venció. Pide uno nuevo.
      </span>
      <span v-else>
        El código vence en
        <strong class="font-semibold tabular-nums">{{ time }}</strong>
      </span>
    </p>
    <div
      class="mt-2 h-1 overflow-hidden rounded-pill bg-line"
      aria-hidden="true"
    >
      <span
        class="block h-full origin-left transition-transform duration-1000 ease-linear motion-reduce:transition-none"
        :class="tone.bar"
        :style="{ transform: `scaleX(${progress})` }"
      />
    </div>
  </div>
</template>
