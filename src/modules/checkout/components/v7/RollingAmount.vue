<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";
import type { CartCurrency } from "../../models/checkout.model";
import { formatMoney } from "../../utils/money";

/** Importe que cuenta desde el valor anterior cuando cambia. */
const props = defineProps<{ value: number; currency?: CartCurrency | null }>();

const DURATION_MS = 450;
const el = ref<HTMLElement | null>(null);
const shown = ref(props.value);
let previous = props.value;
let frame = 0;

watch(
  () => props.value,
  (to) => {
    const from = previous;
    previous = to;
    cancelAnimationFrame(frame);
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    if (calm) {
      shown.value = to;
      return;
    }
    el.value?.animate?.(
      [{ translate: `0 ${to < from ? "-" : ""}.35em`, opacity: 0.3 }, { translate: "0 0", opacity: 1 }],
      { duration: 380, easing: "ease-out" },
    );
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / DURATION_MS);
      shown.value = k < 1 ? Math.round((from + (to - from) * (1 - (1 - k) ** 3)) * 100) / 100 : to;
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  },
);
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<template>
  <span ref="el" class="cp-amount">{{ formatMoney(shown, currency) }}</span>
</template>
