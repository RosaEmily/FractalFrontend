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
  <form novalidate class="flex flex-col gap-8" @submit.prevent="submit">
    <div class="flex justify-between items-center pb-5 border-b border-line">
      <span class="font-display text-[1.375rem] font-bold text-secondary-900 tracking-tight">Hoja de reclamación</span>
      <span class="font-mono text-[0.6875rem] text-secondary-400 uppercase tracking-widest">{{ new Date().toLocaleDateString('es-PE') }}</span>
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
