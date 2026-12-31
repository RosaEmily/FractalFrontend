<script setup lang="ts">
import { Checkbox, InputMask } from 'primevue'
import { InputPhoneCore, InputTextCore, SelectCore } from '@/shared/components'
import LabelCore from '@/shared/components/core/label/index.vue'
import MessageCore from '@/shared/components/core/message/index.vue'
import { DOCUMENT_TYPE_OPTIONS } from '@/modules/admin/constants/options'
import { useComplaintProgress } from './progress'
import { useComplaintFormContext } from '../../../composables/complaintForm'

const { form, errors, docRule, guardianDocRule, onBlur } = useComplaintFormContext()

const { ok, stepClass, errorCount } = useComplaintProgress()
</script>

<template>
  <!-- 2. Consumidor -->
  <fieldset class="flex flex-col gap-3.5" v-bind="stepClass('data')">
    <legend class="step-label w-full" :data-errors="errorCount('data')"><span class="text-primary-500">02</span> Tus datos<span class="h-px flex-1 bg-line-soft" aria-hidden="true" /></legend>
    <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
      <InputTextCore v-model="form.firstName" class="landing-field" :class="{ 'lr-ok': ok('firstName') }" label="Nombre" required name="firstName" autocomplete="given-name"
        :invalid="!!errors.firstName" :message-error="errors.firstName" @focusout="onBlur('firstName')" />
      <InputTextCore v-model="form.lastName" class="landing-field" :class="{ 'lr-ok': ok('lastName') }" label="Apellido" required name="lastName" autocomplete="family-name"
        :invalid="!!errors.lastName" :message-error="errors.lastName" @focusout="onBlur('lastName')" />
    </div>

    <div class="grid grid-cols-1 xs:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3.5">
      <SelectCore v-model="form.documentType" class="landing-field" label="Tipo de documento" required
        :options="DOCUMENT_TYPE_OPTIONS" option-label="label" option-value="value" overlay-class="contact-select-panel" />
      <div class="landing-field" :class="{ 'lr-ok': ok('documentNumber') }">
        <LabelCore text="Número de documento" html-for="documentNumber" required />
        <InputMask
          v-if="docRule.mask"
          id="documentNumber"
          v-model="form.documentNumber"
          :mask="docRule.mask"
          placeholder="12345678"
          inputmode="numeric"
          class="w-full"
          :invalid="!!errors.documentNumber"
          @focusout="onBlur('documentNumber')"
        />
        <InputTextCore
          v-else
          v-model="form.documentNumber"
          :max-length="docRule.max"
          :invalid="!!errors.documentNumber"
          @focusout="onBlur('documentNumber')"
        />
        <MessageCore v-if="errors.documentNumber" :text="errors.documentNumber" severity="error" variant="simple" />
      </div>
    </div>

    <InputTextCore v-model="form.email" class="landing-field" :class="{ 'lr-ok': ok('email') }" label="Correo electrónico" required name="email" type="email" autocomplete="email"
      placeholder="tu@correo.com" :invalid="!!errors.email" :message-error="errors.email" @focusout="onBlur('email')" />

    <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
      <InputPhoneCore v-model="form.phone" class="landing-field" :class="{ 'lr-ok': ok('phone') }" name="phone" label="Celular" hint-label="opcional" :invalid="!!errors.phone" :message-error="errors.phone" @focusout="onBlur('phone')" />
      <InputTextCore v-model="form.address" class="landing-field" :class="{ 'lr-ok': ok('address') }" label="Domicilio" required name="address" autocomplete="street-address"
        placeholder="Av. / Calle, distrito" :invalid="!!errors.address" :message-error="errors.address" @focusout="onBlur('address')" />
    </div>

    <label
      class="choice flex items-center gap-2.5 border rounded-md px-3.5 py-2.5 cursor-pointer transition-colors font-body text-[0.75rem] text-secondary-600 border-line-soft bg-surface-page not-has-checked:hover:border-secondary-300 has-checked:border-primary-500 has-checked:bg-accent-soft/40"
    >
      <Checkbox v-model="form.isMinor" binary input-id="isMinor" />
      Soy menor de edad (la hoja la presenta mi padre, madre o tutor)
    </label>

    <div v-if="form.isMinor" class="flex flex-col gap-3.5 bg-surface-cream border border-line rounded-md p-4">
      <p class="font-mono text-micro tracking-widest uppercase text-secondary-500">Datos del padre, madre o tutor</p>
      <InputTextCore v-model="form.guardianName" class="landing-field" :class="{ 'lr-ok': ok('guardianName') }" label="Nombre completo" required autocomplete="off"
        :invalid="!!errors.guardianName" :message-error="errors.guardianName" @focusout="onBlur('guardianName')" />
      <div class="grid grid-cols-1 xs:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3.5">
        <SelectCore v-model="form.guardianDocumentType" class="landing-field" label="Tipo de documento" required
          :options="DOCUMENT_TYPE_OPTIONS" option-label="label" option-value="value" overlay-class="contact-select-panel" />
        <InputTextCore v-model="form.guardianDocument" class="landing-field" :class="{ 'lr-ok': ok('guardianDocument') }" label="Número de documento" required
          :max-length="guardianDocRule.max" :placeholder="guardianDocRule.length === 8 ? '12345678' : ''"
          :invalid="!!errors.guardianDocument" :message-error="errors.guardianDocument" @focusout="onBlur('guardianDocument')" />
      </div>
    </div>
  </fieldset>
</template>
