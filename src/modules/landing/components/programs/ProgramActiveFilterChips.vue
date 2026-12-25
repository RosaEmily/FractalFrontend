<script setup lang="ts">
import { mdiRestore } from "@mdi/js";
import { HeroCore } from "@/shared/components";

export interface ActiveFilterChip {
  key: 'types' | 'tags' | 'teachers' | 'currencies'
  value: string | number
  label: string
}

defineProps<{ chips: ActiveFilterChip[] }>()
const emit = defineEmits<{
  remove: [key: ActiveFilterChip['key'], value: string | number]
  clear: []
}>()
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 mb-6">
    <span
      v-for="chip in chips"
      :key="`${chip.key}-${chip.value}`"
      class="inline-flex items-center gap-2 pl-3.5 pr-2 py-1.5 bg-surface-paper border border-line rounded-full font-body text-small font-semibold text-secondary-900 shadow-sm"
    >
      {{ chip.label }}
      <button
        type="button"
        aria-label="Quitar filtro"
        class="w-4.5 h-4.5 rounded-full flex items-center justify-center bg-surface-page text-secondary-500 hover:bg-line-soft transition-colors"
        @click="emit('remove', chip.key, chip.value)"
      >
        <svg width="8" height="8" viewBox="0 0 8 8"><path d="M1 1L7 7M7 1L1 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      </button>
    </span>
    <button
      type="button"
      class="ml-1 h-8.5 px-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-accent-tint bg-accent-soft font-body text-caption font-semibold text-primary-600 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
      @click="emit('clear')"
    >
      <HeroCore :path="mdiRestore" class="size-3.5" />
      Limpiar todo
    </button>
  </div>
</template>
