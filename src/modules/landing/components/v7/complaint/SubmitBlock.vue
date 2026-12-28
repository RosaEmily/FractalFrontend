<script setup lang="ts">
import { Checkbox } from 'primevue'
import MessageCore from '@/shared/components/core/message/index.vue'
import { CaptchaFieldUi } from '@/shared/components'
import { useComplaintFormContext } from '../../../composables/complaintForm'

const { captcha, captchaError, form, errors, sending, sendError } = useComplaintFormContext()
</script>

<template>
  <!-- Consentimiento + envío -->
  <div class="flex flex-col gap-3.5">
    <div>
      <label class="flex items-start gap-2.5 font-body text-[0.75rem] text-secondary-600 leading-snug cursor-pointer bg-surface-page border border-line-soft rounded-md px-3 py-2.5">
        <Checkbox v-model="form.consent" binary input-id="consent" :invalid="!!errors.consent" class="mt-0.5 shrink-0" />
        Declaro que los datos son ciertos y autorizo su uso para atender esta hoja de reclamación.
      </label>
      <MessageCore v-if="errors.consent" :text="errors.consent" severity="error" variant="simple" />
    </div>

    <CaptchaFieldUi
      v-model:answer="captcha.answer.value"
      :image="captcha.image.value"
      :loading="captcha.loading.value"
      :failed="captcha.failed.value"
      :error="captchaError"
      @refresh="captcha.load()"
    />

    <p v-if="sendError" id="lr-fail" role="alert">{{ sendError }}</p>

    <button
      id="lr-send"
      type="submit"
      :disabled="sending"
      class="group w-full flex items-center justify-between pl-6 pr-2 py-2 bg-primary-500 text-white font-body text-[0.875rem] font-semibold rounded-full shadow-accent hover:-translate-y-0.5 transition-transform duration-200 mt-1 disabled:opacity-60 disabled:cursor-wait disabled:hover:translate-y-0"
    >
      <span v-if="sending" class="wait"><i />Registrando…</span>
      <template v-else>Registrar hoja de reclamación</template>
      <span class="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8H13M9 4L13 8L9 12"/></svg>
      </span>
    </button>

    <p class="font-body text-caption text-secondary-400 text-center">
      La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante INDECOPI.
    </p>
  </div>
</template>
