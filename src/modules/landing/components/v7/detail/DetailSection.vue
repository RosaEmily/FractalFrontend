<script setup lang="ts">
/** Sección del detalle: título, bajada y entrada al verse. */
import { onBeforeUnmount, onMounted, ref, useId } from "vue";

defineProps<{ title: string; sub?: string }>();

const id = useId();
const root = ref<HTMLElement | null>(null);
let io: IntersectionObserver | null = null;

/*
 * Umbral 0 y no `useReveal`: con 12 cursos o docentes la sección es más alta que
 * varias pantallas y nunca llegaría a verse un 15 % de ella.
 */
onMounted(() => {
  if (typeof IntersectionObserver === "undefined") return;
  io = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      root.value?.classList.add("rv-in");
      io?.disconnect();
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  io.observe(root.value!);
});
onBeforeUnmount(() => io?.disconnect());
</script>

<template>
  <section ref="root" class="dt-sec" :aria-labelledby="id">
    <h2 :id="id">{{ title }}</h2>
    <p v-if="sub" class="dt-sub">{{ sub }}</p>
    <slot />
  </section>
</template>
