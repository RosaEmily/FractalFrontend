<script lang="ts">
/* Sin imagen (o rota): el cubo de la maqueta, nunca un hueco. */
const PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 80 60%22%3E%3Crect width=%2280%22 height=%2260%22 fill=%22%23f3ead9%22/%3E%3Cpath d=%22M28 38l12-7 12 7-12 7zM40 17v14M28 24l12-7 12 7v14%22 fill=%22none%22 stroke=%22%23c84011%22 stroke-width=%222%22/%3E%3C/svg%3E";
</script>

<script setup lang="ts">
import { ref, watch } from "vue";

const props = defineProps<{ src?: string | null }>();
const broken = ref(false);
watch(() => props.src, () => (broken.value = false));
</script>

<template>
  <img :src="!broken && src ? src : PLACEHOLDER" alt="" @error="broken = true" />
</template>
