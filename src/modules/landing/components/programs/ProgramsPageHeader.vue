<script setup lang="ts">
import { SelectCore } from '@/shared/components'
import { sortOptions } from '@/modules/landing/composables/usePrograms'

const sortBy = defineModel<string>('sortBy', { required: true })
</script>

<template>
  <section class="bg-surface-page border-b border-line px-6 md:px-16 py-14">
    <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 flex-wrap">
      <div>
        <p class="font-mono text-[0.6875rem] tracking-widest uppercase text-secondary-400 mb-3">CATÁLOGO · {{ new Date().getFullYear() }}</p>
        <h1 class="font-display font-bold text-[clamp(48px,6vw,72px)] leading-[0.98] tracking-tight text-secondary-900">
          Programas<span class="text-primary-500">.</span>
        </h1>
        <p class="font-body text-[1rem] text-secondary-500 leading-relaxed mt-3 max-w-xl">
          Programas activos en BIM, AutoCAD, Civil 3D y herramientas digitales AEC.
          Filtra por tipo, tag, precio o duración.
        </p>
      </div>

      <!-- Sort (desktop) -->
      <div class="hidden lg:flex items-center gap-3">
        <span class="font-mono text-[0.625rem] tracking-widest uppercase text-secondary-400">ORDENAR POR</span>
        <SelectCore
          v-model="sortBy"
          class="landing-select w-64"
          :options="sortOptions"
          option-label="label"
          option-value="value"
        />
      </div>
    </div>
  </section>
</template>
