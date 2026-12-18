<script setup lang="ts">
import { computed } from "vue";
import { TagCore } from "@/shared/components";

export type PillTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "accent"
  | "neutral";

interface Props {
  label: string;
  tone?: PillTone;
  /** Punto de color a la izquierda, como en AdmStatusPago del diseño. */
  dot?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  tone: "neutral",
  dot: true,
});

const toneProp = computed(() =>
  props.tone === "neutral" ? undefined : props.tone,
);
</script>

<template>
  <TagCore
    :tone="toneProp"
    :unstyled="props.tone === 'neutral'"
    class="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill text-adm-sm font-semibold whitespace-nowrap"
    :class="{ 'bg-admin-pane text-secondary-400': props.tone === 'neutral' }"
  >
    <span v-if="dot" class="w-1.5 h-1.5 rounded-full bg-current" />
    {{ label }}
  </TagCore>
</template>
