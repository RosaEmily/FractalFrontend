<script setup lang="ts">
import { computed } from "vue";
import { HeroCore } from "@/shared/components";
import {
  mdiAlertCircleOutline,
  mdiAlertOutline,
  mdiChevronRight,
  mdiInformationOutline,
} from "@mdi/js";
import type { AttentionItemDTO } from "../../dto/coordinator.dto";

const props = defineProps<{ item: AttentionItemDTO; actionable: boolean }>();
defineEmits<{ open: [] }>();

/* Clases literales: Tailwind no detecta nombres armados en runtime. */
const TONES: Record<string, { tile: string; icon: string }> = {
  critical: {
    tile: "bg-danger-soft text-danger-DEFAULT",
    icon: mdiAlertCircleOutline,
  },
  warning: { tile: "bg-amber-soft text-amber-deep", icon: mdiAlertOutline },
  info: { tile: "bg-info-soft text-info-DEFAULT", icon: mdiInformationOutline },
};
const tone = computed(
  () => TONES[props.item.severity] ?? (TONES.info as (typeof TONES)[string]),
);
</script>

<template>
  <component
    :is="actionable ? 'button' : 'div'"
    :type="actionable ? 'button' : undefined"
    class="adm-row w-full flex items-center gap-3.5 px-3 py-3.5 text-left border-b border-line-soft last:border-0"
    :class="actionable ? 'cursor-pointer' : ''"
    @click="actionable && $emit('open')"
  >
    <span
      class="size-10 shrink-0 rounded-xl grid place-items-center"
      :class="tone.tile"
    >
      <HeroCore :path="tone.icon" class="size-5" />
    </span>
    <span class="min-w-0 flex-1">
      <span class="block text-secondary-900 font-medium">{{ item.title }}</span>
      <span class="block text-adm-sm text-secondary-500 mt-0.5">
        {{ item.detail }}
      </span>
    </span>
    <span
      class="shrink-0 font-display text-adm-lg font-bold text-secondary-900 tabular-nums"
    >
      {{ item.count }}
    </span>
    <HeroCore
      v-if="actionable"
      :path="mdiChevronRight"
      class="size-4 text-secondary-400 shrink-0"
    />
  </component>
</template>
