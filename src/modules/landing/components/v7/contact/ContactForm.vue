<script setup lang="ts">
import { Checkbox } from 'primevue'
import { nextTick, ref } from 'vue'
import { CaptchaFieldUi, InputPhoneCore, InputTextCore, SelectCore, TextAreaCore } from '@/shared/components'
import MessageCore from '@/shared/components/core/message/index.vue'
import LabelCore from '@/shared/components/core/label/index.vue'
import { useContactForm } from '../../../composables/useContactForm'
import { useServiceReload } from '@/shared/composables/useServiceStatus'

defineProps<{ formNote: string }>()

const { captcha, captchaError, form, sent, sending, sendError, website, errors, onBlur, submit, resetForm, programOptions, programsLoading, programsFailed, loadPrograms } = useContactForm()
useServiceReload(() => (programsFailed.value ? loadPrograms() : undefined))

/* El paso en el que se escribe se marca. */
const root = ref<HTMLElement | null>(null)
const step = ref(0)
function onFocus(event: FocusEvent) {
  const labels = [...(root.value?.querySelectorAll('.step-label') ?? [])]
  step.value = labels.filter((l) => l.compareDocumentPosition(event.target as Node) & Node.DOCUMENT_POSITION_FOLLOWING).length
}

/* Tras un envío con errores, los campos señalados se sacuden. */
async function send() {
  await submit()
  if (sent.value) {
    // El formulario se encoge a la constancia: sin esto queda fuera de la vista.
    await nextTick()
    const done = root.value?.querySelector<HTMLElement>('.ct-done')
    done?.scrollIntoView({ block: 'center' })
    done?.focus({ preventScroll: true })
    return
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  root.value?.querySelectorAll('.landing-field:has(.p-invalid, [aria-invalid="true"])').forEach((el) =>
    el.animate?.({ translate: ['0', '-6px', '6px', '-4px', '4px', '0'] }, 380))
}

/** "Escribir mi pregunta" (preguntas frecuentes) trae hasta el mensaje. */
function focusMessage() {
  const field = root.value?.querySelector<HTMLTextAreaElement>('textarea[name="message"]')
  field?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  field?.focus({ preventScroll: true })
}
defineExpose({ focusMessage })
</script>

<template>
      <div ref="root" class="ct-form">
      <div class="contact-form relative overflow-hidden bg-surface-paper border border-line rounded-lg shadow-md p-5 sm:p-8 self-start">
        <!-- Filete de acento: ancla la tarjeta al color de marca -->
        <div class="absolute inset-x-0 top-0 h-1 bg-primary-500" aria-hidden="true" />

        <!-- Form header -->
        <div class="flex justify-between items-start gap-4 pb-4 mb-5 border-b border-line">
          <div>
            <p class="font-mono text-micro tracking-widest uppercase text-primary-500 mb-1">Escríbenos</p>
            <h2 class="font-display text-[1.25rem] font-bold text-secondary-900 tracking-tight leading-tight">Envíanos un mensaje</h2>
            <p class="font-body text-small text-secondary-500 mt-1">Cuéntanos qué necesitas y te orientamos.</p>
          </div>
          <span class="shrink-0 flex items-center gap-2 font-body text-[0.75rem] font-medium text-secondary-600 bg-surface-page border border-line px-3 py-1 rounded-full">
            <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse-dot" />
            En línea
          </span>
        </div>

        <!-- Success state -->
        <div v-if="sent" tabindex="-1" class="ct-done outline-none flex flex-col items-center text-center gap-4 py-8">
          <div class="w-14 h-14 rounded-full bg-accent-soft text-primary-500 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 6L9 17L4 12"/>
            </svg>
          </div>
          <p class="font-display font-bold text-[1.25rem] text-secondary-900">¡Mensaje recibido!</p>
          <p class="font-body text-[0.9375rem] text-secondary-500">Un asesor de Fractal Studio te contactará en las próximas 24 horas hábiles.</p>
          <button id="ct-again" type="button" @click="resetForm" class="font-mono text-[0.75rem] text-primary-500 uppercase tracking-widest hover:underline mt-2">
            Enviar otro mensaje
          </button>
        </div>

        <!-- Form -->
        <form v-else novalidate @submit.prevent="send" @focusin="onFocus" class="flex flex-col gap-3.5">
          <!-- Señuelo anti-bots: fuera de pantalla y fuera del tabulador -->
          <div class="sr-only" aria-hidden="true">
            <label>No llenar este campo<input v-model="website" type="text" name="website" tabindex="-1" autocomplete="off" /></label>
          </div>

          <p class="step-label" :class="{ on: step === 1 }">
            <span class="text-primary-500">01</span> Tus datos
            <span class="h-px flex-1 bg-line-soft" aria-hidden="true" />
          </p>

          <!-- Name row -->
          <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
            <InputTextCore v-model="form.firstName" class="landing-field" label="Nombre" required name="firstName" autocomplete="given-name"
              placeholder="Diego" :invalid="!!errors.firstName" :message-error="errors.firstName" @focusout="onBlur('firstName')" />
            <InputTextCore v-model="form.lastName" class="landing-field" label="Apellido" required name="lastName" autocomplete="family-name"
              placeholder="Vargas" :invalid="!!errors.lastName" :message-error="errors.lastName" @focusout="onBlur('lastName')" />
          </div>

          <InputTextCore v-model="form.email" class="landing-field" label="Correo electrónico" required name="email" type="email" autocomplete="email"
            placeholder="diego@ejemplo.com" :invalid="!!errors.email" :message-error="errors.email" @focusout="onBlur('email')" />

          <!-- Phone + Profession -->
          <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
            <InputPhoneCore v-model="form.phone" class="landing-field" name="phone" label="Celular" hint-label="opcional" :invalid="!!errors.phone" :message-error="errors.phone" @focusout="onBlur('phone')" />
            <InputTextCore v-model="form.profession" class="landing-field" label="Profesión" hint-label="opcional" name="profession"
              placeholder="Arquitecto / Ing. Civil" :invalid="!!errors.profession" :message-error="errors.profession" @focusout="onBlur('profession')" />
          </div>

          <p class="step-label mt-1" :class="{ on: step === 2 }">
            <span class="text-primary-500">02</span> Tu consulta
            <span class="h-px flex-1 bg-line-soft" aria-hidden="true" />
          </p>

          <!-- Program select -->
          <div>
            <LabelCore text="Programa de interés" hint="opcional" />
            <SelectCore
              v-model="form.program"
              class="landing-field"
              :options="programOptions"
              option-label="label"
              option-value="value"
              :placeholder="programsLoading ? 'Cargando programas…' : 'Selecciona un programa'"
              :disabled="programsLoading"
              overlay-class="contact-select-panel"
              scroll-height="14rem"
              show-clear
            />
            <p v-if="programsFailed" class="ct-note" role="alert">
              No pudimos cargar los programas.
              <button type="button" @click="loadPrograms">Reintentar</button>
            </p>
          </div>

          <!-- Message -->
          <div>
            <TextAreaCore
              v-model="form.message"
              class="landing-field"
              label="Mensaje"
              required
              name="message"
              :rows="3"
              placeholder="Cuéntanos sobre tu meta profesional…"
              :invalid="!!errors.message"
              :message-error="errors.message"
              @focusout="onBlur('message')"
            />
            <p class="font-mono text-micro text-secondary-400 text-right mt-1">{{ form.message.length }}/2000</p>
          </div>

          <!-- Consent -->
          <div>
            <label class="flex items-start gap-2.5 font-body text-[0.75rem] text-secondary-600 leading-snug cursor-pointer bg-surface-page border border-line-soft rounded-md px-3 py-2.5">
              <Checkbox v-model="form.consent" binary input-id="consent" :invalid="!!errors.consent" class="mt-0.5 shrink-0" />
              Acepto recibir información sobre programas, becas y novedades de Fractal Studio.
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

          <p v-if="sendError" role="alert" class="font-body text-small text-danger-DEFAULT">
            {{ sendError }}
          </p>

          <!-- Submit -->
          <button
            type="submit"
            :disabled="sending"
            class="group w-full flex items-center justify-between pl-6 pr-2 py-2 bg-primary-500 text-white font-body text-[0.875rem] font-semibold rounded-full shadow-accent hover:-translate-y-0.5 transition-transform duration-200 mt-1 disabled:opacity-60 disabled:cursor-wait disabled:hover:translate-y-0"
          >
            {{ sending ? 'Enviando…' : 'Enviar consulta' }}
            <span class="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 8H13M9 4L13 8L9 12"/>
              </svg>
            </span>
          </button>

          <p class="font-body text-caption text-secondary-400 text-center">
            {{ formNote }}
          </p>
        </form>
      </div>
  </div>
</template>
