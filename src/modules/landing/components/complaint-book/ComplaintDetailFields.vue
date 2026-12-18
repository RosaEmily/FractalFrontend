<script setup lang="ts">
import { TextAreaCore } from '@/shared/components'
import { useComplaintFormContext } from '../../composables/complaintForm'

const { form, errors, onBlur } = useComplaintFormContext()
</script>

<template>
  <!-- 4. Detalle -->
  <fieldset class="flex flex-col gap-3.5">
    <legend class="step-label w-full"><span class="text-primary-500">04</span> Detalle<span class="h-px flex-1 bg-line-soft" aria-hidden="true" /></legend>
    <div>
      <TextAreaCore v-model="form.detail" class="landing-field" label="¿Qué ocurrió?" required name="detail" :rows="4"
        placeholder="Describe los hechos con fechas y datos que ayuden a revisar tu caso."
        :invalid="!!errors.detail" :message-error="errors.detail" @focusout="onBlur('detail')" />
      <p class="font-mono text-[0.625rem] text-secondary-400 text-right mt-1">{{ form.detail.length }}/3000</p>
    </div>
    <div>
      <TextAreaCore v-model="form.consumerRequest" class="landing-field" label="¿Qué solicitas?" required name="consumerRequest" :rows="2"
        placeholder="Ej. Devolución del pago, reprogramación de la clase..."
        :invalid="!!errors.consumerRequest" :message-error="errors.consumerRequest" @focusout="onBlur('consumerRequest')" />
      <p class="font-mono text-[0.625rem] text-secondary-400 text-right mt-1">{{ form.consumerRequest.length }}/2000</p>
    </div>
  </fieldset>
</template>
