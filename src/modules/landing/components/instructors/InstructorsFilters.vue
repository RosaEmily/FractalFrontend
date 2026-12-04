<script setup lang="ts">
import { InputTextCore } from '@/shared/components'

defineProps<{ filters: string[]; activeFilter: string }>()
const search = defineModel<string>('search', { required: true })
const emit = defineEmits<{ setFilter: [f: string]; searchInput: [] }>()
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 mb-9">
    <span class="font-mono text-[0.625rem] tracking-widest uppercase text-secondary-400">FILTRAR POR ESPECIALIDAD</span>
    <div class="w-px h-4 bg-line mx-1.5" />
    <button
      v-for="f in filters"
      :key="f"
      @click="emit('setFilter', f)"
      :class="[
        'px-4 py-2 font-body text-[0.8125rem] font-medium rounded-full border transition-all duration-150',
        activeFilter === f
          ? 'bg-secondary-900 text-white border-secondary-900'
          : 'bg-surface-paper text-secondary-900 border-line hover:border-secondary-900',
      ]"
    >{{ f }}</button>

    <!-- Search -->
    <div class="ml-auto flex items-center gap-2 px-3.5 py-0 bg-surface-paper border border-line rounded-full h-9.5 min-w-52">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="text-secondary-400 shrink-0" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="11" cy="11" r="7"/><path d="M21 21L16.5 16.5"/>
      </svg>
      <InputTextCore
        v-model="search"
        class="field-bare w-full"
        type="text"
        placeholder="Buscar docente..."
        @input="emit('searchInput')"
      />
    </div>
  </div>
</template>
