<script setup lang="ts">
/** Tarjeta de la hoja o su constancia; la franja superior avanza al llenarla. */
import { computed, nextTick, ref, watch } from 'vue'
import { useComplaintFormContext } from '../../../composables/complaintForm'
import { useComplaintProgress } from './progress'
import ComplaintDone from './ComplaintDone.vue'
import ComplaintSheet from './ComplaintSheet.vue'

const { submitted, sending, form } = useComplaintFormContext()
const { total } = useComplaintProgress()
const ready = computed(() => total.value === 1 && form.value.consent)

/* Tras enviar o volver a empezar, se sube hasta la tarjeta. */
const root = ref<HTMLElement | null>(null)
watch(submitted, async (done) => {
  await nextTick()
  root.value?.scrollIntoView({ behavior: 'smooth' })
  root.value?.querySelector<HTMLElement>(done ? '#lr-done' : 'input[name="firstName"]')?.focus({ preventScroll: true })
})
</script>

<template>
  <div ref="root" class="lr-form" :class="{ busy: sending }">
    <div
      class="contact-form relative overflow-hidden bg-surface-paper border border-line rounded-lg shadow-md p-5 sm:p-8 self-start"
      :class="{ 'lr-ready': ready }" :style="{ '--all': submitted || !total ? 1 : total }"
    >
      <div class="absolute inset-x-0 top-0 h-1 bg-primary-500" aria-hidden="true" />
      <ComplaintDone v-if="submitted" />
      <ComplaintSheet v-else />
    </div>
  </div>
</template>
