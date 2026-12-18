<script setup lang="ts">
import { computed } from "vue";
import type { TagCoreProps, TagCoreTone } from "./type";
import { Tag } from "primevue";

const props = withDefaults(defineProps<TagCoreProps>(), {});

/* Clases literales: Tailwind no detecta nombres construidos en runtime. */
const TONES: Record<TagCoreTone, string> = {
  success: "bg-success-soft text-success-DEFAULT",
  warning: "bg-amber-soft text-amber-DEFAULT",
  danger: "bg-danger-soft text-danger-DEFAULT",
  info: "bg-info-soft text-info-DEFAULT",
  accent: "bg-accent-soft text-primary-600",
};

const toneClass = computed(() => (props.tone ? TONES[props.tone] : undefined));
const tagProps = computed(() => ({
  value: props.value,
  severity: props.severity,
  rounded: props.rounded,
  icon: props.icon,
  dt: props.dt,
  pt: props.pt,
  ptOptions: props.ptOptions,
  unstyled: props.tone ? true : props.unstyled,
}));
</script>
<template>
  <Tag v-bind="tagProps" :class="toneClass">
    <template v-if="$slots.default" #default><slot /></template>
  </Tag>
</template>
