<script setup lang="ts">
import { ref, watch } from "vue";
import ImageCore from "@/shared/components/core/image/index.vue";

const props = defineProps<{ src?: string | null; imageClass: string; fallback?: string }>();

// Una dirección que no carga se trata igual que no tener imagen.
const failed = ref(false);
watch(
  () => props.src,
  () => (failed.value = false),
);
</script>

<template>
  <!-- `error` de una imagen no burbujea: se escucha en captura. -->
  <span v-if="src && !failed" class="contents" @error.capture="failed = true">
    <ImageCore :src="src" :image-class="imageClass" preview />
  </span>
  <img v-else-if="fallback" :src="fallback" alt="Sin imagen" :class="imageClass" />
  <span v-else class="text-secondary-400">—</span>
</template>
