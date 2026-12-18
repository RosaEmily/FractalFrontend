<script setup lang="ts">
import { useComplaintFormContext } from '../../composables/complaintForm'
import ComplaintTypeFields from './ComplaintTypeFields.vue'
import ComplaintConsumerFields from './ComplaintConsumerFields.vue'
import ComplaintGoodFields from './ComplaintGoodFields.vue'
import ComplaintDetailFields from './ComplaintDetailFields.vue'
import ComplaintSubmitBlock from './ComplaintSubmitBlock.vue'

const { website, submit } = useComplaintFormContext()
</script>

<template>
  <form novalidate class="flex flex-col gap-6" @submit.prevent="submit">
    <div class="flex justify-between items-start gap-4 pb-4 mb-2 border-b border-line">
      <div>
        <p class="font-mono text-[0.625rem] tracking-widest uppercase text-primary-500 mb-1">Libro de reclamaciones</p>
        <h2 class="font-display text-[1.25rem] font-bold text-secondary-900 tracking-tight leading-tight">Hoja de reclamación</h2>
      </div>
      <span class="shrink-0 font-mono text-[0.6875rem] text-secondary-500 uppercase tracking-widest bg-surface-page border border-line px-3 py-1 rounded-full">{{ new Date().toLocaleDateString('es-PE') }}</span>
    </div>

    <!-- Señuelo anti-bots -->
    <div class="sr-only" aria-hidden="true">
      <label>No llenar este campo<input v-model="website" type="text" name="website" tabindex="-1" autocomplete="off" /></label>
    </div>

    <ComplaintTypeFields />
    <ComplaintConsumerFields />
    <ComplaintGoodFields />
    <ComplaintDetailFields />
    <ComplaintSubmitBlock />
  </form>
</template>
