<script setup lang="ts">
/** La hoja: mismos campos y mismo envío; suma el avance y el estado de envío. */
import ComplaintTypeFields from '../../complaint-book/ComplaintTypeFields.vue'
import { useComplaintFormContext } from '../../../composables/complaintForm'
import ConsumerFields from './ConsumerFields.vue'
import GoodFields from './GoodFields.vue'
import DetailFields from './DetailFields.vue'
import SubmitBlock from './SubmitBlock.vue'

const { website, submit, sending } = useComplaintFormContext()
const today = new Date().toLocaleDateString('es-PE')
</script>

<template>
  <form novalidate class="flex flex-col gap-6" :aria-busy="sending" @submit.prevent="submit">
    <div class="flex justify-between items-start gap-4 pb-4 mb-2 border-b border-line">
      <div>
        <p class="font-mono text-micro tracking-widest uppercase text-primary-500 mb-1">Libro de reclamaciones</p>
        <h2 class="font-display text-[1.25rem] font-bold text-secondary-900 tracking-tight leading-tight">Hoja de reclamación</h2>
      </div>
      <span class="shrink-0 font-mono text-caption text-secondary-500 uppercase tracking-widest bg-surface-page border border-line px-3 py-1 rounded-full">{{ today }}</span>
    </div>

    <!-- Señuelo anti-bots -->
    <div class="sr-only" aria-hidden="true">
      <label>No llenar este campo<input v-model="website" type="text" name="website" tabindex="-1" autocomplete="off" /></label>
    </div>

    <ComplaintTypeFields :inert="sending || undefined" />
    <ConsumerFields :inert="sending || undefined" />
    <GoodFields :inert="sending || undefined" />
    <DetailFields :inert="sending || undefined" />
    <SubmitBlock />
  </form>
</template>
