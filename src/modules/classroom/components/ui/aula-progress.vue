<script setup lang="ts">
import { ProgressBarCore } from "@/shared/components/core";

defineProps<{
  value: number | null;
  /** Barra secundaria (peso evaluado) en azul, la principal en accent. */
  tone?: "accent" | "info" | "success";
  showLabel?: boolean;
}>();
</script>

<template>
  <ProgressBarCore :value="value" :tone="tone" :show-label="showLabel" />
</template>
