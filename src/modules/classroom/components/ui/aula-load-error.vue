<script setup lang="ts">
import { mdiAlertCircleOutline } from "@mdi/js";
import AulaEmpty from "./aula-empty.vue";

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
    sub: "Revisa tu conexión e inténtalo de nuevo.",
  },
);

defineEmits<{ retry: [] }>();
</script>

<template>
  <AulaEmpty :title="title" :sub="sub" :icon="mdiAlertCircleOutline">
    <button
      type="button"
      class="cursor-pointer text-adm-base font-semibold text-primary-500 underline"
      @click="$emit('retry')"
    >
      Reintentar
    </button>
  </AulaEmpty>
</template>
