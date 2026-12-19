<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { defineAsyncComponent, ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import { InputTextCore } from "@/shared/components";
import FieldPreview from "../../../components/field-preview.vue";
import FaqPreview from "../components/faq-preview.vue";
import { faqSchema } from "../schemas/faq.schema";
import faqService from "../services/faq.service";
import type { FaqBodyDTO } from "../dto/faq.dto";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<FaqBodyDTO>({
  question: null,
  answer: null,
});

// El editor (Tiptap/ProseMirror) se descarga solo al abrir este formulario.
const RichTextCore = defineAsyncComponent(
  () => import("@/shared/components/core/rich-text/index.vue"),
);

const { loadingData, loadFailed, load } = useEditLoad(
  () => faqService.edit(identifier.value),
  (resp) => {
    initialValues.value = {
      question: resp.question,
      answer: resp.answer,
    };
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar FAQ"
    :schema="faqSchema"
    :initialValues="initialValues"
    redirect="faqs.list"
    :service="(body) => faqService.update(identifier, body)"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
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
      <RichTextCore
        v-model="fields.answer.value as string"
        label="Respuesta"
        placeholder="Escribe la respuesta…"
        :min-height="180"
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
