<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { z } from "zod";
import { ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import { InputTextCore, InputNumberCore } from "@/shared/components";
import {
  WEIGHT_LIMIT,
  SCORE_LIMIT,
} from "@/modules/admin/constants/numeric-limits";
import courseEvaluationService from "../services/course-evaluation.service";
import type { CourseEvaluationBodyDTO } from "../dto/course-evaluation.dto";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<CourseEvaluationBodyDTO>({
  offer_course_id: null,
  evaluation_type_id: null,
  name: null,
  weight: null,
  max_score: null,
});

const formSchema = z.object({
  offer_course_id: z.number({ message: "Selecciona el curso del programa" }),
  evaluation_type_id: z.number({ message: "Selecciona el tipo de evaluación" }),
  name: z
    .string({ message: "El nombre es obligatorio" })
    .min(3, { message: "Debe tener al menos 3 caracteres" })
    .max(100, { message: "No puede tener más de 100 caracteres" }),
  weight: z
    .number({ message: "El peso es obligatorio" })
    .min(WEIGHT_LIMIT.min, { message: "No puede ser negativo" })
    .max(WEIGHT_LIMIT.max, { message: "El peso no puede superar 100%" }),
  max_score: z
    .number({ message: "La nota máxima es obligatoria" })
    .min(SCORE_LIMIT.min, { message: "No puede ser negativa" })
    .max(SCORE_LIMIT.max, { message: "Valor demasiado alto" }),
});

/*
 * Curso y tipo de evaluación no se pueden cambiar: la API los descarta en el
 * update. Se muestran como texto de solo lectura.
 */
const courseLabel = ref<string>("—");
const typeLabel = ref<string>("—");

const { loadingData, loadFailed, load } = useEditLoad(
  () => courseEvaluationService.edit(identifier.value),
  (resp) => {
    courseLabel.value =
      [resp.courseName, resp.offerName].filter(Boolean).join(" · ") || "—";
    typeLabel.value = resp.evaluationTypeName ?? "—";

    initialValues.value = {
      offer_course_id: resp.offerCourseId,
      evaluation_type_id: resp.evaluationTypeId,
      name: resp.name,
      weight: resp.weight,
      max_score: resp.maxScore,
    };
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar evaluación"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="courseEvaluations.list"
    :service="(body) => courseEvaluationService.update(identifier, body)"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="5"
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <InputTextCore
        :model-value="courseLabel"
        label="Curso del programa"
        disabled
        hint-label="No se puede cambiar una vez creada la evaluación."
      />

      <InputTextCore
        v-model="fields.name.value"
        label="Nombre de la evaluación"
        required
        hint-label="Ej: Examen parcial, Proyecto final."
        :invalid="!!errors.name"
        :message-error="errors.name"
      />

      <InputTextCore
        :model-value="typeLabel"
        label="Tipo de evaluación"
        disabled
        hint-label="No se puede cambiar una vez creada la evaluación."
      />

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputNumberCore
          v-model="fields.weight.value"
          label="Peso (%)"
          required
          hint-label="La suma de los pesos del curso debe dar 100."
          :min="WEIGHT_LIMIT.min"
          :max="WEIGHT_LIMIT.max"
          :min-fraction-digits="0"
          :max-fraction-digits="2"
          :invalid="!!errors.weight"
          :message-error="errors.weight"
        />
        <InputNumberCore
          v-model="fields.max_score.value"
          label="Nota máxima"
          required
          :min="SCORE_LIMIT.min"
          :max="SCORE_LIMIT.max"
          :min-fraction-digits="0"
          :max-fraction-digits="2"
          :invalid="!!errors.max_score"
          :message-error="errors.max_score"
        />
      </div>
    </template>
  </CrudForm>
</template>