<script setup lang="ts">
import { z } from "zod";
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import { InputTextCore, TextAreaCore } from "@/shared/components";
import FieldPreview from "../../../components/field-preview.vue";
import FaqPreview from "../components/faq-preview.vue";
import faqService from "../services/faq.service";
import type { FaqBodyDTO } from "../dto/faq.dto";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<FaqBodyDTO>({
  question: null,
  answer: null,
});

const ANSWER_MAX = 2000;

const formSchema = z.object({
  question: z
    .string({ message: "La pregunta es obligatoria" })
    .min(6, { message: "Debe tener al menos 6 caracteres" })
    .max(255, { message: "No puede tener más de 255 caracteres" }),
  answer: z
    .string({ message: "La respuesta es obligatoria" })
    .min(6, { message: "Debe tener al menos 6 caracteres" })
    .max(ANSWER_MAX, {
      message: `No puede tener más de ${ANSWER_MAX} caracteres`,
    }),
});

const loadingData = ref<boolean>(true);

onMounted(async () => {
  const resp = await faqService.edit(identifier.value);
  loadingData.value = false;
  if (!resp) return;

  initialValues.value = {
    question: resp.question,
    answer: resp.answer,
  };
});
</script>

<template>
  <CrudForm
    title="Actualizar FAQ"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="faqs.list"
    :service="(body) => faqService.update(identifier, body)"
    :loading-data="loadingData"
    :skeleton-fields="1"
    skeleton-textarea
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <InputTextCore
        v-model="fields.question.value"
        label="Pregunta"
        :invalid="!!errors.question"
        :message-error="errors.question"
      />
      <TextAreaCore
        v-model="fields.answer.value"
        label="Respuesta"
        :rows="5"
        :messages-info="[
          `${String(fields.answer.value ?? '').length} de ${ANSWER_MAX} caracteres.`,
        ]"
        :invalid="!!errors.answer"
        :message-error="errors.answer"
      />

      <FieldPreview hint="así se ve en Contacto → Preguntas frecuentes">
        <FaqPreview
          :question="fields.question.value"
          :answer="fields.answer.value"
        />
      </FieldPreview>
    </template>
  </CrudForm>
</template>
