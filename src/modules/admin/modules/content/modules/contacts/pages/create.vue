<script setup lang="ts">
import { ref } from "vue";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import {
  InputPhoneCore,
  InputTextCore,
  SelectCore,
  ToggleCore,
  LabelCore,
} from "@/shared/components";
import ContactPreviews from "../../../components/contact-previews.vue";
import contactService from "../services/contact.service";
import {
  CONTACT_TYPE_OPTIONS,
  CONTACT_VALUE_PLACEHOLDER,
} from "../constants/contact.constant";
import { contactSchema } from "../utils/contact-schema";
import type { ContactBodyDTO } from "../dto/contact.dto";

const initialValues = ref<ContactBodyDTO>({
  description: null,
  type: null,
  value: null,
  isFavorite: false,
});

const formSchema = contactSchema;
</script>

<template>
  <CrudForm
    title="Crear contacto"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="contacts.list"
    :service="(body) => contactService.create(body)"
  >
    <template #default="{ fields, errors }">
      <InputTextCore
        v-model="fields.description.value"
        label="Descripción"
        required
        placeholder="Correo electrónico general"
        :invalid="!!errors.description"
        :message-error="errors.description"
      />

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <SelectCore
          v-model="fields.type.value"
          label="Tipo"
          required
          :options="CONTACT_TYPE_OPTIONS"
          option-label="label"
          option-value="value"
          placeholder="Selecciona un tipo"
          :invalid="!!errors.type"
          :message-error="errors.type"
        />
        <InputPhoneCore
          v-if="fields.type.value === 'mobile' || fields.type.value === 'phone'"
          v-model="fields.value.value"
          name="value"
          label="Valor"
          required
          :placeholder="CONTACT_VALUE_PLACEHOLDER[fields.type.value as string]"
          :invalid="!!errors.value"
          :message-error="errors.value"
        />
        <InputTextCore
          v-else
          v-model="fields.value.value"
          label="Valor"
          required
          :placeholder="
            CONTACT_VALUE_PLACEHOLDER[fields.type.value as string] ?? ''
          "
          :invalid="!!errors.value"
          :message-error="errors.value"
        />
      </div>

      <ContactPreviews
        :contact="{
          type: fields.type.value as string | null,
          value: fields.value.value as string | null,
        }"
      />

      <div>
        <LabelCore
          text="Destacado"
          hint="Aparece primero en el pie de página. En la web solo se muestra el primer contacto destacado de cada tipo."
        />
        <ToggleCore v-model="fields.isFavorite.value" />
      </div>
    </template>
  </CrudForm>
</template>
