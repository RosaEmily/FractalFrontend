<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { withDialCode } from "@/modules/admin/utils/document-schema";
import { ref } from "vue";
import { useRoute } from "vue-router";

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

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<ContactBodyDTO>({
  description: null,
  type: null,
  value: null,
  isFavorite: false,
});

const formSchema = contactSchema;

const { loadingData, loadFailed, load } = useEditLoad(
  () => contactService.edit(identifier.value),
  (resp) => {
    initialValues.value = {
      description: resp.description,
      type: resp.type,
      value:
        resp.type === "mobile" || resp.type === "phone"
          ? withDialCode(resp.value)
          : resp.value,
      isFavorite: resp.isFavorite,
    };
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar contacto"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="contacts.list"
    :service="(body) => contactService.update(identifier, body)"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="3"
    submit-label="Actualizar"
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
