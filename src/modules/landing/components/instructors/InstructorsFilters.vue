<script setup lang="ts">
import { mdiClose, mdiMagnify } from '@mdi/js'
import { HeroCore, InputTextCore } from '@/shared/components'

defineProps<{ filters: string[]; activeFilter: string }>()
const search = defineModel<string>('search', { required: true })
const emit = defineEmits<{ setFilter: [f: string]; searchInput: [] }>()

function clearSearch() {
  search.value = ''
  emit('searchInput')
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 mb-9">
    <span class="font-mono text-micro tracking-widest uppercase text-secondary-400">FILTRAR POR ESPECIALIDAD</span>
    <div class="w-px h-4 bg-line mx-1.5" />
    <button
      v-for="f in filters"
      :key="f"
      @click="emit('setFilter', f)"
      :class="[
        'px-4 py-2 font-body text-small font-medium rounded-full border transition-all duration-150',
        activeFilter === f
          ? 'bg-secondary-900 text-white border-secondary-900'
          : 'bg-surface-paper text-secondary-900 border-line hover:border-secondary-900',
      ]"
    >{{ f }}</button>

    <!-- Search -->
    <div class="group flex h-11 w-full items-center gap-2.5 rounded-full border border-line bg-surface-paper pr-2 pl-1.5 shadow-sm transition-all focus-within:border-primary-500 focus-within:shadow-md sm:ml-auto sm:w-80">
      <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-primary-600 transition-colors group-focus-within:bg-primary-500 group-focus-within:text-white">
        <HeroCore :path="mdiMagnify" class="size-4" />
      </span>
      <InputTextCore
        v-model="search"
        class="field-bare min-w-0 flex-1"
        :pt="{ root: { 'aria-label': 'Buscar docente por nombre' } }"
        type="text"
        placeholder="Buscar por nombre…"
        @input="emit('searchInput')"
      />
      <button
        v-if="search"
        type="button"
        aria-label="Borrar búsqueda"
        class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-secondary-400 transition-colors hover:bg-surface-cream hover:text-secondary-900"
        @click="clearSearch"
      >
        <HeroCore :path="mdiClose" class="size-4" />
      </button>
    </div>
  </div>
</template>
