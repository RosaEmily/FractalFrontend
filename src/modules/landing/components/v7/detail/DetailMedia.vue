<script setup lang="ts">
/** Imagen del panel, entera sobre sí misma desenfocada; sin imagen (o si falla) queda el dibujo. */
import { computed } from "vue";
import HomePicture from "../../home/HomePicture.vue";

const props = defineProps<{ src?: string | null; alt: string; art: number; big?: boolean }>();

const ART = [
  "M50 40H270V160H50zM140 40V110M140 135V160M50 100H100M125 100H140M205 40V85M205 110V160M205 110H270M100 100a25 25 0 0 1 25 25",
  "M160 30l90 45v70l-90 45-90-45V75zM70 75l90 45 90-45M160 120v70M115 52l90 45v70M205 52l-90 45v70",
  "M20 150c50-10 60-60 110-55s50 55 100 40 50-70 75-75M20 172c50-10 60-60 110-55s50 55 100 40 50-70 75-75M20 128c50-10 60-60 110-55s50 55 100 40 50-70 75-75",
];
const lines = computed(() => ART[props.art % ART.length]!.split(/(?=M)/));
</script>

<template>
  <div class="dt-media" :class="{ big }">
    <svg viewBox="0 0 320 200" aria-hidden="true">
      <path v-for="(d, i) in lines" :key="i" pathLength="1" :style="{ '--i': i }" :d="d" />
      <path v-for="(d, i) in lines" :key="`run-${i}`" class="run" pathLength="1" :style="{ '--i': i }" :d="d" />
    </svg>
    <HomePicture :src="src" :alt="alt" />
  </div>
</template>
