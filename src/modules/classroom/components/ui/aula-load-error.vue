<script setup lang="ts">
import ServiceState from "@/shared/components/ui/service-state/index.vue";

/**
 * Estado de error de una carga: dice qué no se pudo traer y ofrece reintentar.
 * Evita que un fallo deje la pantalla en blanco o con cifras falsas.
 */
withDefaults(
  defineProps<{
    title?: string;
    sub?: string;
  }>(),
  {
    title: "No pudimos cargar la información",
    sub: "",
  },
);

defineEmits<{ retry: [] }>();
</script>

<template>
  <ServiceState :title="title" :description="sub" @retry="$emit('retry')" />
</template>
