<script setup lang="ts">
defineProps<{
  shown: number
  totalRecords: number
  currentPage: number
  totalPages: number
  pageNumbers: (number | string)[]
}>()
const emit = defineEmits<{ goPage: [n: number] }>()
</script>

<template>
  <div class="mt-14 pt-8 border-t border-line flex items-center justify-between gap-4 flex-wrap">
    <span class="font-mono text-micro tracking-widest uppercase text-secondary-400">
      MOSTRANDO {{ shown }} DE {{ totalRecords }} INSTRUCTORES
    </span>
    <div class="flex flex-wrap items-center justify-center gap-1.5">
      <button
        @click="emit('goPage', currentPage - 1)"
        :disabled="currentPage === 1"
        class="px-4 min-h-11 font-body text-[0.844rem] font-semibold bg-surface-paper text-secondary-900 border border-line rounded-full hover:bg-surface-cream transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
      >← Anterior</button>

      <template v-for="page in pageNumbers" :key="page">
        <span v-if="page === '...'" class="size-11 flex items-center justify-center font-mono text-[0.75rem] text-secondary-400">…</span>
        <button
          v-else
          @click="emit('goPage', page as number)"
          :class="[
            'size-11 rounded-full font-body text-[0.875rem] font-semibold border transition-colors',
            currentPage === page
              ? 'bg-primary-500 text-white border-primary-500'
              : 'bg-surface-paper text-secondary-900 border-line hover:bg-surface-cream',
          ]"
        >{{ page }}</button>
      </template>

      <button
        @click="emit('goPage', currentPage + 1)"
        :disabled="currentPage === totalPages"
        class="px-4 min-h-11 font-body text-[0.844rem] font-semibold bg-secondary-900 text-white border border-secondary-900 rounded-full hover:opacity-80 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
      >Siguiente →</button>
    </div>
  </div>
</template>
