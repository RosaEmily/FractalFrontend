<script setup lang="ts">
defineProps<{ shown: number; totalCount: number }>()
const viewMode = defineModel<'grid' | 'list'>('viewMode', { required: true })
</script>

<template>
  <div class="flex items-center justify-between mb-6">
    <span class="font-mono text-[0.625rem] tracking-widest uppercase text-secondary-400">
      MOSTRANDO {{ shown }} DE {{ totalCount }} PROGRAMAS
    </span>
    <!-- View toggle -->
    <div class="flex gap-1.5">
      <button
        @click="viewMode = 'grid'"
        :class="[
          'w-9 h-9 rounded-lg border flex items-center justify-center transition-colors',
          viewMode === 'grid'
            ? 'bg-secondary-900 text-white border-secondary-900'
            : 'bg-surface-paper text-secondary-900 border-line hover:bg-surface-cream',
        ]"
      >
        <svg width="14" height="14" viewBox="0 0 14 14"><rect x="1" y="1" width="5" height="5" fill="currentColor"/><rect x="8" y="1" width="5" height="5" fill="currentColor"/><rect x="1" y="8" width="5" height="5" fill="currentColor"/><rect x="8" y="8" width="5" height="5" fill="currentColor"/></svg>
      </button>
      <button
        @click="viewMode = 'list'"
        :class="[
          'w-9 h-9 rounded-lg border flex items-center justify-center transition-colors',
          viewMode === 'list'
            ? 'bg-secondary-900 text-white border-secondary-900'
            : 'bg-surface-paper text-secondary-900 border-line hover:bg-surface-cream',
        ]"
      >
        <svg width="14" height="14" viewBox="0 0 14 14"><rect x="1" y="2" width="12" height="2" fill="currentColor"/><rect x="1" y="6" width="12" height="2" fill="currentColor"/><rect x="1" y="10" width="12" height="2" fill="currentColor"/></svg>
      </button>
    </div>
  </div>
</template>
