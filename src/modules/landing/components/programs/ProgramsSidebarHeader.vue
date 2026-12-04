<script setup lang="ts">
defineProps<{ activeFilterCount: number }>()
</script>

<template>
<!-- Sidebar header -->
<div class="flex items-center justify-between pb-4 mb-5 border-b border-line">
  <span class="font-display text-[0.9375rem] font-bold text-secondary-900 flex items-center gap-2.5">
    <span class="w-7.5 h-7.5 rounded-md bg-accent-tint text-primary-600 flex items-center justify-center shrink-0">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
        <path d="M3 5H21L15 12V19L9 21V12L3 5Z"/>
      </svg>
    </span>
    Filtros
  </span>
  <span v-if="activeFilterCount > 0"
    class="font-mono text-[0.625rem] px-2 py-0.5 bg-accent-soft text-primary-500 rounded-full tracking-wide font-semibold uppercase">
    {{ activeFilterCount }} activos
  </span>
</div>
</template>
