<script setup lang="ts">
import { InputNumber, RadioButton } from 'primevue'
import { InputTextCore, SelectCore } from '@/shared/components'
import LabelCore from '@/shared/components/core/label/index.vue'
import MessageCore from '@/shared/components/core/message/index.vue'
import { useComplaintFormContext } from '../../composables/complaintForm'
import { CONTRACTED_TYPES as CONTRACTED } from '../../composables/complaintSchema'

const { form, errors, offerOptions, currencyOptions, onBlur } = useComplaintFormContext()
</script>

<template>
  <!-- 3. Bien contratado -->
  <fieldset class="flex flex-col gap-3.5">
    <legend class="font-mono text-[0.625rem] tracking-widest uppercase text-secondary-400 mb-3">3 · BIEN CONTRATADO</legend>

    <div class="flex gap-2" role="radiogroup" aria-label="Tipo de bien contratado">
      <label
        v-for="c in CONTRACTED"
        :key="c.value"
        class="flex-1 flex items-center justify-center gap-2 border rounded-full px-4 py-2.5 cursor-pointer font-body text-[0.875rem] font-medium transition-colors"
        :class="form.contractedType === c.value ? 'border-primary-500 bg-accent-soft/40 text-secondary-900' : 'border-line bg-surface-page text-secondary-600 hover:border-primary-500/40'"
      >
        <RadioButton v-model="form.contractedType" :value="c.value" name="contractedType" />
        {{ c.title }}
      </label>
    </div>

    <div>
      <LabelCore text="Programa" hint="opcional" />
      <SelectCore v-model="form.offerId" class="landing-field" :options="offerOptions" option-label="label" option-value="value"
        placeholder="— Selecciona el programa —" show-clear filter />
    </div>

    <InputTextCore v-model="form.goodDescription" class="landing-field" label="Descripción" required name="goodDescription"
      placeholder="Ej. Curso AutoCAD 2D y 3D" :invalid="!!errors.goodDescription" :message-error="errors.goodDescription" @blur="onBlur('goodDescription')" />

    <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
      <div class="landing-field">
        <LabelCore text="Monto reclamado" html-for="amount" hint="opcional" />
        <InputNumber v-model="form.amount" input-id="amount" :min="0" :min-fraction-digits="2" :max-fraction-digits="2"
          locale="es-PE" placeholder="0.00" fluid :invalid="!!errors.amount" @blur="onBlur('amount')" />
        <MessageCore v-if="errors.amount" :text="errors.amount" severity="error" variant="simple" />
      </div>
      <SelectCore v-model="form.currencyId" class="landing-field" label="Moneda" :options="currencyOptions" option-label="label" option-value="value"
        placeholder="— Moneda —" :invalid="!!errors.currencyId" :message-error="errors.currencyId" />
    </div>
  </fieldset>
</template>
