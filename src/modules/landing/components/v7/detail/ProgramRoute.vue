<script setup lang="ts">
/** Ruta de la línea de carrera: los pasos se llenan a medida que se baja. */
import { onBeforeUnmount, onMounted, ref } from "vue";
import type { Offer } from "../../../models/offer.model";
import { clockTime } from "./detail-format";

defineProps<{ offer: Offer; open: Set<number> }>();
const emit = defineEmits<{ go: [index: number] }>();

const list = ref<HTMLOListElement | null>(null);
let queued = 0;

function flow() {
  queued = 0;
  const ol = list.value;
  if (!ol) return;
  const items = ol.children as HTMLCollectionOf<HTMLElement>;
  const progress = (innerHeight * 0.75 - ol.getBoundingClientRect().top) / (innerHeight * 0.55);
  Array.from(items).forEach((item, i) => {
    const fill = Math.min(1, Math.max(0, progress * items.length - i));
    item.style.setProperty("--f", fill.toFixed(3));
    item.classList.toggle("lit", fill > 0);
  });
}
const queue = () => { queued ||= requestAnimationFrame(flow); };

/* La landing desplaza un contenedor propio, no la ventana: se escucha en captura. */
onMounted(() => {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  window.addEventListener("scroll", queue, { capture: true, passive: true });
  window.addEventListener("resize", queue, { passive: true });
  flow();
});
onBeforeUnmount(() => {
  window.removeEventListener("scroll", queue, { capture: true });
  window.removeEventListener("resize", queue);
  cancelAnimationFrame(queued);
});
</script>

<template>
  <ol ref="list" class="dt-route">
    <li v-for="(c, i) in offer.courses" :key="i" :style="{ '--i': i }">
      <button type="button" :class="{ now: open.has(i) }" @click="emit('go', i)">
        <i>{{ i + 1 }}</i>
        <span>
          <b>{{ c.name }}</b>
          <small v-if="c.schedules?.[0]">{{ c.schedules[0].day }} · {{ clockTime(c.schedules[0].start_time) }}</small>
        </span>
      </button>
    </li>
  </ol>
</template>
