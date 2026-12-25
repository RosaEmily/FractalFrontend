<script setup lang="ts">
/** Opción de filtro: casilla, nombre y cuántos programas tiene. */
import { mdiCheck } from "@mdi/js";
import { HeroCore } from "@/shared/components";

defineProps<{ label: string; count: number; checked: boolean }>();

defineEmits<{ toggle: [] }>();
</script>

<template>
  <button
    type="button"
    role="checkbox"
    class="group flex w-full items-center gap-3 rounded-sm px-2 py-2 font-body text-small text-left cursor-pointer transition-colors hover:bg-surface-page focus-visible:outline-2 focus-visible:outline-primary-500"
    :class="checked ? 'text-secondary-900 font-semibold' : 'text-secondary-700'"
    :aria-checked="checked"
    @click="$emit('toggle')"
  >
    <span
      class="size-4.5 shrink-0 rounded-[0.25rem] border-[1.5px] inline-flex items-center justify-center transition-colors"
      :class="
        checked
          ? 'border-primary-500 bg-primary-500 text-white'
          : 'border-secondary-400 bg-surface-paper group-hover:border-secondary-900'
      "
      aria-hidden="true"
    >
      <HeroCore v-if="checked" :path="mdiCheck" class="size-3.5" />
    </span>
    <span class="flex-1 min-w-0">{{ label }}</span>
    <span class="font-mono text-caption text-secondary-400">{{ count }}</span>
  </button>
</template>
