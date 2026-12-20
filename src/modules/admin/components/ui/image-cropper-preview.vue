<script setup lang="ts">
import type { StyleValue } from "vue";

defineProps<{
  shape: "circle" | "square";
  styleMap: StyleValue;
}>();
</script>

<template>
  <!-- Así quedará: la misma vista previa que verá la gente -->
  <div
    class="flex shrink-0 flex-row items-center gap-3 sm:w-28 sm:flex-col sm:text-center"
  >
    <span
      class="block size-20 shrink-0 overflow-hidden border border-line bg-surface-sand bg-no-repeat shadow-sm"
      :class="shape === 'circle' ? 'rounded-full' : 'rounded-adm-md'"
      :style="styleMap"
      role="img"
      aria-label="Vista previa del recorte"
    />
    <span class="text-adm-xs leading-snug text-secondary-500">
      Así se verá tu foto
    </span>
  </div>
</template>
