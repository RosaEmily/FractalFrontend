<script setup lang="ts">
import ProgramSortMenu from './ProgramSortMenu.vue'

defineProps<{ shown: number; totalCount: number }>()
const sortBy = defineModel<string>('sortBy', { required: true })
const viewMode = defineModel<'grid' | 'list'>('viewMode', { required: true })
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
    <span class="font-mono text-micro tracking-widest uppercase text-secondary-400">
      MOSTRANDO {{ shown }} DE {{ totalCount }} PROGRAMAS
    </span>
    <div class="flex items-center gap-3">
      <!-- En móvil el orden va en la barra de arriba, junto a "Filtros" -->
      <ProgramSortMenu v-model="sortBy" class="hidden w-60 lg:block" />
      <!-- View toggle -->
      <div class="flex gap-1.5">
      <button
        type="button"
        aria-label="Ver en cuadrícula"
        :aria-pressed="viewMode === 'grid'"
        @click="viewMode = 'grid'"
        :class="[
          'size-11 sm:size-9 rounded-lg border flex items-center justify-center transition-colors',
          viewMode === 'grid'
            ? 'bg-secondary-900 text-white border-secondary-900'
            : 'bg-surface-paper text-secondary-900 border-line hover:bg-surface-cream',
        ]"
      >
        <svg width="14" height="14" viewBox="0 0 14 14"><rect x="1" y="1" width="5" height="5" fill="currentColor"/><rect x="8" y="1" width="5" height="5" fill="currentColor"/><rect x="1" y="8" width="5" height="5" fill="currentColor"/><rect x="8" y="8" width="5" height="5" fill="currentColor"/></svg>
      </button>
      <button
        type="button"
        aria-label="Ver en lista"
        :aria-pressed="viewMode === 'list'"
        @click="viewMode = 'list'"
        :class="[
          'size-11 sm:size-9 rounded-lg border flex items-center justify-center transition-colors',
          viewMode === 'list'
            ? 'bg-secondary-900 text-white border-secondary-900'
            : 'bg-surface-paper text-secondary-900 border-line hover:bg-surface-cream',
        ]"
      >
        <svg width="14" height="14" viewBox="0 0 14 14"><rect x="1" y="2" width="12" height="2" fill="currentColor"/><rect x="1" y="6" width="12" height="2" fill="currentColor"/><rect x="1" y="10" width="12" height="2" fill="currentColor"/></svg>
      </button>
      </div>
    </div>
  </div>
</template>
