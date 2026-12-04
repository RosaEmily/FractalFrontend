<script setup lang="ts">
import { Checkbox } from 'primevue'
import MessageCore from '@/shared/components/core/message/index.vue'
import { useComplaintFormContext } from '../../composables/complaintForm'

const { form, errors, sending, sendError } = useComplaintFormContext()
</script>

<template>
  <!-- Consentimiento + envío -->
  <div class="flex flex-col gap-4">
    <div>
      <label class="flex items-start gap-2.5 font-body text-[0.781rem] text-secondary-600 leading-relaxed cursor-pointer">
        <Checkbox v-model="form.consent" binary input-id="consent" :invalid="!!errors.consent" class="mt-0.5 shrink-0" />
        Declaro que los datos son ciertos y autorizo su uso para atender esta hoja de reclamación.
      </label>
      <MessageCore v-if="errors.consent" :text="errors.consent" severity="error" variant="simple" />
    </div>

    <p v-if="sendError" role="alert" class="font-body text-[0.8125rem] text-danger-DEFAULT">{{ sendError }}</p>

    <button
      type="submit"
      :disabled="sending"
      class="w-full flex items-center justify-between px-6 py-4 bg-primary-500 text-white font-body text-[0.9375rem] font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-wait"
    >
      {{ sending ? 'Registrando…' : 'Registrar hoja de reclamación' }}
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8H13M9 4L13 8L9 12"/></svg>
    </button>

    <p class="font-body text-[0.719rem] text-secondary-400 text-center">
      La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante INDECOPI.
    </p>
  </div>
</template>
