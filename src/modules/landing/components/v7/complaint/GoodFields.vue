<script setup lang="ts">
import { InputNumber, RadioButton } from 'primevue'
import { InputTextCore, SelectCore } from '@/shared/components'
import LabelCore from '@/shared/components/core/label/index.vue'
import MessageCore from '@/shared/components/core/message/index.vue'
import { useComplaintProgress } from './progress'
import { useComplaintFormContext } from '../../../composables/complaintForm'
import { CONTRACTED_TYPES as CONTRACTED } from '../../../composables/complaintSchema'

const { form, errors, offerOptions, currencyOptions, optionsLoading, optionsFailed, loadOptions, onBlur } = useComplaintFormContext()

const { ok, stepClass, errorCount } = useComplaintProgress()
</script>

<template>
  <!-- 3. Bien contratado -->
  <fieldset class="flex flex-col gap-3.5" v-bind="stepClass('good')">
    <legend class="step-label w-full" :data-errors="errorCount('good')"><span class="text-primary-500">03</span> Bien contratado<span class="h-px flex-1 bg-line-soft" aria-hidden="true" /></legend>

    <div class="flex gap-2" role="radiogroup" aria-label="Tipo de bien contratado">
      <label
        v-for="c in CONTRACTED"
        :key="c.value"
        class="choice flex-1 flex items-center justify-center gap-2 border rounded-full px-4 py-2 cursor-pointer font-body text-small font-medium transition-colors border-line bg-surface-page text-secondary-600 not-has-checked:hover:border-primary-500/40 has-checked:border-primary-500 has-checked:bg-accent-soft/40 has-checked:text-secondary-900"
      >
        <RadioButton v-model="form.contractedType" :value="c.value" name="contractedType" />
        {{ c.title }}
      </label>
    </div>

    <div>
      <LabelCore text="Programa" hint="opcional" />
      <SelectCore v-model="form.offerId" class="landing-field" :options="offerOptions" option-label="label" option-value="value"
        :placeholder="optionsLoading ? 'Cargando programas…' : 'Selecciona el programa'" :disabled="optionsLoading"
        empty-filter-message="No hay programas con ese texto." empty-message="No hay programas disponibles." overlay-class="contact-select-panel" scroll-height="14rem" show-clear filter />
      <p v-if="optionsFailed" class="lr-note" role="alert">
        No pudimos cargar los programas y las monedas.
        <button type="button" @click="loadOptions">Reintentar</button>
      </p>
    </div>

    <InputTextCore v-model="form.goodDescription" class="landing-field" :class="{ 'lr-ok': ok('goodDescription') }" label="Descripción" required name="goodDescription"
      placeholder="Ej. Curso AutoCAD 2D y 3D" :invalid="!!errors.goodDescription" :message-error="errors.goodDescription" @focusout="onBlur('goodDescription')" />

    <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
      <div class="landing-field">
        <LabelCore text="Monto reclamado" html-for="amount" hint="opcional" />
        <InputNumber v-model="form.amount" input-id="amount" :min="0" :min-fraction-digits="2" :max-fraction-digits="2"
          locale="es-PE" placeholder="0.00" fluid :invalid="!!errors.amount" @focusout="onBlur('amount')" />
        <MessageCore v-if="errors.amount" :text="errors.amount" severity="error" variant="simple" />
      </div>
      <SelectCore v-model="form.currencyId" class="landing-field" label="Moneda" :options="currencyOptions" option-label="label" option-value="value"
        placeholder="Moneda" overlay-class="contact-select-panel" :invalid="!!errors.currencyId" :message-error="errors.currencyId" />
    </div>
  </fieldset>
</template>
