<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from "vue";
import { createBuilding } from "./building";

const props = defineProps<{
  door: "classroom" | "admin";
  names: string[];
  card: HTMLElement;
  view: HTMLElement;
}>();

const svg = useTemplateRef<SVGSVGElement>("svg");
let building: ReturnType<typeof createBuilding> | null = null;

onMounted(() => {
  // jsdom y navegadores muy viejos no traen `matchMedia`: sin edificio, el resto funciona.
  if (!svg.value || !window.matchMedia) return;
  building = createBuilding({ svg: svg.value, card: props.card, view: props.view });
  building.show(props.door, props.names);
});
watch(() => props.door, () => building?.show(props.door, props.names));
onBeforeUnmount(() => building?.destroy());
</script>

<template>
  <svg id="model" ref="svg" aria-hidden="true"></svg>
</template>
