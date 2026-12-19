<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { z } from "zod";
import { ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import { InputNumberCore, InputTextCore, SelectCore, TextAreaCore } from "@/shared/components";
import NameSuggestions from "../components/name-suggestions.vue";
import paymentMethodService from "../services/payment-method.service";
import { PAYMENT_METHOD_TYPE_OPTIONS, SUGGESTED_TYPE } from "../constants/payment-method.constant";
import type { PaymentMethodBodyDTO } from "../dto/payment-method.dto";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<PaymentMethodBodyDTO>({
  name: null,
  description: null,
  type: "card",
  sort_order: 0,
});

const formSchema = z.object({
  name: z
    .string({ message: "El nombre es obligatorio" })
    .min(2, { message: "Debe tener al menos 2 caracteres" })
    .max(255, { message: "No puede tener más de 255 caracteres" }),
  description: z
    .string()
    .max(255, { message: "No puede tener más de 255 caracteres" })
    .nullable()
    .optional(),
  type: z.enum(["card", "wallet", "redirect"], { message: "Selecciona un tipo" }),
  sort_order: z
    .number({ message: "El orden es obligatorio" })
    .int({ message: "Debe ser un número entero" })
    .min(0, { message: "No puede ser negativo" }),
});

const { loadingData, loadFailed, load } = useEditLoad(
  () => paymentMethodService.edit(identifier.value),
  (resp) => {
    initialValues.value = {
      name: resp.name,
      description: resp.description,
      type: resp.type,
      sort_order: resp.sort_order,
    };
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar método de pago"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="paymentMethods.list"
    :service="(body) => paymentMethodService.update(identifier, body)"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="1"
    skeleton-textarea
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <InputTextCore
        v-model="fields.name.value"
        label="Nombre"
        :invalid="!!errors.name"
        :message-error="errors.name"
      />
      <NameSuggestions
        v-model="fields.name.value"
        @pick="(name) => { const t = SUGGESTED_TYPE[name]; if (t) fields.type.value = t; }"
      />
      <SelectCore
        v-model="fields.type.value"
        label="Tipo"
        optionLabel="label"
        optionValue="value"
        placeholder="Selecciona un tipo"
        :options="PAYMENT_METHOD_TYPE_OPTIONS"
        :invalid="!!errors.type"
        :message-error="errors.type"
      />
      <InputNumberCore
        v-model="fields.sort_order.value"
        label="Orden"
        :min="0"
        :max-fraction-digits="0"
        :invalid="!!errors.sort_order"
        :message-error="errors.sort_order"
      />
      <TextAreaCore
        v-model="fields.description.value"
        label="Descripción"
        :rows="3"
        :invalid="!!errors.description"
        :message-error="errors.description"
      />
    </template>
  </CrudForm>
</template>
