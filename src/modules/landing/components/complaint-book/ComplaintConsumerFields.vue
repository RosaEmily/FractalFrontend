<script setup lang="ts">
import { Checkbox, InputMask } from 'primevue'
import { InputPhoneCore, InputTextCore, SelectCore } from '@/shared/components'
import LabelCore from '@/shared/components/core/label/index.vue'
import MessageCore from '@/shared/components/core/message/index.vue'
import { DOCUMENT_TYPE_OPTIONS } from '@/modules/admin/constants/options'
import { useComplaintFormContext } from '../../composables/complaintForm'

const { form, errors, docRule, onBlur } = useComplaintFormContext()
</script>

<template>
  <!-- 2. Consumidor -->
  <fieldset class="flex flex-col gap-3.5">
    <legend class="font-mono text-[0.625rem] tracking-widest uppercase text-secondary-400 mb-3">2 · TUS DATOS</legend>
    <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
      <InputTextCore v-model="form.firstName" class="landing-field" label="Nombre" required name="firstName" autocomplete="given-name"
        :invalid="!!errors.firstName" :message-error="errors.firstName" @blur="onBlur('firstName')" />
      <InputTextCore v-model="form.lastName" class="landing-field" label="Apellido" required name="lastName" autocomplete="family-name"
        :invalid="!!errors.lastName" :message-error="errors.lastName" @blur="onBlur('lastName')" />
    </div>

    <div class="grid grid-cols-1 xs:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3.5">
      <SelectCore v-model="form.documentType" class="landing-field" label="Tipo de documento" required
        :options="DOCUMENT_TYPE_OPTIONS" option-label="label" option-value="value" />
      <div class="landing-field">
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
          @blur="onBlur('documentNumber')"
        />
        <InputTextCore
          v-else
          v-model="form.documentNumber"
          :max-length="docRule.max"
          :invalid="!!errors.documentNumber"
          @blur="onBlur('documentNumber')"
        />
        <MessageCore v-if="errors.documentNumber" :text="errors.documentNumber" severity="error" variant="simple" />
      </div>
    </div>

    <InputTextCore v-model="form.email" class="landing-field" label="Correo electrónico" required name="email" type="email" autocomplete="email"
      placeholder="tu@correo.com" :invalid="!!errors.email" :message-error="errors.email" @blur="onBlur('email')" />

    <div class="grid grid-cols-1 xs:grid-cols-2 gap-3.5">
      <InputPhoneCore v-model="form.phone" class="landing-field" name="phone" label="Celular" hint-label="opcional" :invalid="!!errors.phone" :message-error="errors.phone" @blur="onBlur('phone')" />
      <InputTextCore v-model="form.address" class="landing-field" label="Domicilio" required name="address" autocomplete="street-address"
        placeholder="Av. / Calle, distrito" :invalid="!!errors.address" :message-error="errors.address" @blur="onBlur('address')" />
    </div>

    <label class="flex items-center gap-2.5 font-body text-[0.8125rem] text-secondary-600 cursor-pointer w-fit">
      <Checkbox v-model="form.isMinor" binary input-id="isMinor" />
      Soy menor de edad (la hoja la presenta mi padre, madre o tutor)
    </label>
    <div v-if="form.isMinor" class="grid grid-cols-1 xs:grid-cols-2 gap-3.5 bg-surface-page border border-line rounded-lg p-4">
      <InputTextCore v-model="form.guardianName" class="landing-field" label="Padre, madre o tutor" required
        :invalid="!!errors.guardianName" :message-error="errors.guardianName" @blur="onBlur('guardianName')" />
      <InputTextCore v-model="form.guardianDocument" class="landing-field" label="Su documento" required
        :invalid="!!errors.guardianDocument" :message-error="errors.guardianDocument" @blur="onBlur('guardianDocument')" />
    </div>
  </fieldset>
</template>
