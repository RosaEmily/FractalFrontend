<script setup lang="ts">
import { TagCore } from "@/shared/components";
/**
 * Variación contra el periodo anterior: verde si subió, rojo si bajó y gris
 * cuando no hay con qué comparar (un 0% inventado se leería como "no cambió").
 * El texto del periodo ("vs. mes previo") va aparte, en gris, como en los
 * paneles de métricas habituales.
 */
defineProps<{
  percent: number | null;
  /** Qué se compara: "vs. mes previo", "vs. periodo anterior". */
  suffix?: string;
}>();
</script>

<template>
  <span class="inline-flex items-center gap-1.5 flex-wrap">
    <TagCore
      v-if="percent === null"
      unstyled
      class="font-mono text-adm-label font-semibold px-1.5 py-0.5 rounded-pill bg-admin-bg text-secondary-500"
    >
      Sin comparación
    </TagCore>
    <TagCore
      v-else
      :tone="percent >= 0 ? 'success' : 'danger'"
      class="font-mono text-adm-label font-bold px-1.5 py-0.5 rounded-pill"
    >
      {{ percent >= 0 ? "▲" : "▼" }} {{ Math.abs(percent) }}%
    </TagCore>
    <span v-if="suffix && percent !== null" class="text-adm-label text-secondary-400">
      {{ suffix }}
    </span>
  </span>
</template>
