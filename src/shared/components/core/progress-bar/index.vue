<script setup lang="ts">
import { computed } from "vue";
import ProgressBar from "primevue/progressbar";
import type { ProgressBarCoreProps } from "./type";

const props = withDefaults(defineProps<ProgressBarCoreProps>(), {
  tone: "accent",
  showLabel: false,
});

/** Sin dato la barra queda vacía, y el 100% no se desborda. */
const width = computed(() => Math.max(0, Math.min(100, props.value ?? 0)));

const TONES = {
  accent: "bg-primary-500",
  info: "bg-info-DEFAULT",
  success: "bg-success-DEFAULT",
} as const;
</script>

<template>
  <div class="flex items-center gap-2">
    <ProgressBar
      :value="width"
      :show-value="false"
      unstyled
      class="flex-1 h-1.5 rounded-pill bg-control-off overflow-hidden"
      :pt="{
        value: {
          class: ['h-full rounded-pill transition-[width] duration-300', TONES[tone]],
        },
      }"
    />
    <span
      v-if="showLabel"
      class="font-mono text-adm-xs text-secondary-400 shrink-0"
    >
      {{ value === null ? "—" : `${width}%` }}
    </span>
  </div>
</template>
