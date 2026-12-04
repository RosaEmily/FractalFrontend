<script setup lang="ts">
import { Checkbox } from 'primevue'
import { InputPhoneCore, InputTextCore, SelectCore, TextAreaCore } from '@/shared/components'
import MessageCore from '@/shared/components/core/message/index.vue'
import LabelCore from '@/shared/components/core/label/index.vue'
import { useContactForm } from '../../composables/useContactForm'

defineProps<{ formNote: string }>()

const { form, sent, sending, sendError, website, errors, onBlur, submit, resetForm, programOptions } = useContactForm()
</script>

<template>
      <!-- Right: form card -->
      <div class="bg-surface-paper border border-line rounded-lg p-10 self-start">
        <!-- Form header -->
        <div class="flex justify-between items-center pb-5 mb-7 border-b border-line">
          <span class="font-display text-[1.375rem] font-bold text-secondary-900 tracking-tight">Envíanos un mensaje</span>
          <span class="flex items-center gap-2 font-body text-[0.75rem] font-medium text-secondary-600 bg-surface-page border border-line px-3 py-1 rounded-full">
            <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse-dot" />
            En línea
          </span>
        </div>

        <!-- Success state -->
        <div v-if="sent" class="flex flex-col items-center text-center gap-4 py-8">
          <div class="w-14 h-14 rounded-full bg-accent-soft flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e94e1b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 6L9 17L4 12"/>
            </svg>
          </div>
          <p class="font-display font-bold text-[1.25rem] text-secondary-900">¡Mensaje recibido!</p>
          <p class="font-body text-[0.9375rem] text-secondary-500">Un asesor de Fractal Studio te contactará en las próximas 24 horas.</p>
          <button @click="resetForm" class="font-mono text-[0.75rem] text-primary-500 uppercase tracking-widest hover:underline mt-2">
            Enviar otro mensaje
          </button>
        </div>

        <!-- Form -->
        <form v-else novalidate @submit.prevent="submit" class="flex flex-col gap-3.5">
          <!-- Señuelo anti-bots: fuera de pantalla y fuera del tabulador -->
          <div class="sr-only" aria-hidden="true">
            <label>No llenar este campo<input v-model="website" type="text" name="website" tabindex="-1" autocomplete="off" /></label>
          </div>

          <!-- Name row -->
          <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
            <InputTextCore v-model="form.firstName" class="landing-field" label="Nombre" required name="firstName" autocomplete="given-name"
              placeholder="Diego" :invalid="!!errors.firstName" :message-error="errors.firstName" @blur="onBlur('firstName')" />
            <InputTextCore v-model="form.lastName" class="landing-field" label="Apellido" required name="lastName" autocomplete="family-name"
              placeholder="Vargas" :invalid="!!errors.lastName" :message-error="errors.lastName" @blur="onBlur('lastName')" />
          </div>

          <InputTextCore v-model="form.email" class="landing-field" label="Correo electrónico" required name="email" type="email" autocomplete="email"
            placeholder="diego@ejemplo.com" :invalid="!!errors.email" :message-error="errors.email" @blur="onBlur('email')" />

          <!-- Phone + Profession -->
          <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
            <InputPhoneCore v-model="form.phone" class="landing-field" name="phone" label="Celular" hint-label="opcional" :invalid="!!errors.phone" :message-error="errors.phone" @blur="onBlur('phone')" />
            <InputTextCore v-model="form.profession" class="landing-field" label="Profesión" hint-label="opcional" name="profession"
              placeholder="Arquitecto / Ing. Civil" :invalid="!!errors.profession" :message-error="errors.profession" @blur="onBlur('profession')" />
          </div>

          <!-- Program select -->
          <div>
            <LabelCore text="Programa de interés" hint="opcional" />
            <SelectCore
              v-model="form.program"
              class="landing-field"
              :options="programOptions"
              option-label="label"
              option-value="value"
              placeholder="— Selecciona un programa —"
              show-clear
            />
          </div>

          <!-- Message -->
          <div>
            <TextAreaCore
              v-model="form.message"
              class="landing-field"
              label="Mensaje"
              required
              name="message"
              :rows="4"
              placeholder="Cuéntanos sobre tu meta profesional…"
              :invalid="!!errors.message"
              :message-error="errors.message"
              @blur="onBlur('message')"
            />
            <p class="font-mono text-[0.625rem] text-secondary-400 text-right mt-1">{{ form.message.length }}/2000</p>
          </div>

          <!-- Consent -->
          <div>
            <label class="flex items-start gap-2.5 font-body text-[0.781rem] text-secondary-600 leading-relaxed cursor-pointer">
              <Checkbox v-model="form.consent" binary input-id="consent" :invalid="!!errors.consent" class="mt-0.5 shrink-0" />
              Acepto recibir información sobre programas, becas y novedades de Fractal Studio.
            </label>
            <MessageCore v-if="errors.consent" :text="errors.consent" severity="error" variant="simple" />
          </div>

          <p v-if="sendError" role="alert" class="font-body text-[0.8125rem] text-danger-DEFAULT">
            {{ sendError }}
          </p>

          <!-- Submit -->
          <button
            type="submit"
            :disabled="sending"
            class="w-full flex items-center justify-between px-6 py-4 bg-primary-500 text-white font-body text-[0.9375rem] font-semibold rounded-lg hover:opacity-90 transition-opacity mt-2 disabled:opacity-60 disabled:cursor-wait"
          >
            {{ sending ? 'Enviando…' : 'Enviar consulta' }}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 8H13M9 4L13 8L9 12"/>
            </svg>
          </button>

          <p class="font-body text-[0.719rem] text-secondary-400 text-center">
            {{ formNote }}
          </p>
        </form>
      </div>
</template>
