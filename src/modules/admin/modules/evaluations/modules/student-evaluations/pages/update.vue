<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { z } from "zod";
import { ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import {
  InputNumberCore,
  InputTextCore,
  TextAreaCore,
  DatePicketCore,
} from "@/shared/components";
import { SCORE_LIMIT } from "@/modules/admin/constants/numeric-limits";
import studentEvaluationService from "../services/student-evaluation.service";
import type { StudentEvaluationBodyDTO } from "../dto/student-evaluation.dto";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<StudentEvaluationBodyDTO>({
  enrollment_course_id: null,
  course_evaluation_id: null,
  score: null,
  feedback: null,
  evaluated_at: null,
});

const formSchema = z.object({
  enrollment_course_id: z.number({
    message: "Selecciona el curso de la matrícula",
  }),
  course_evaluation_id: z.number({ message: "Selecciona la evaluación" }),
  score: z
    .number()
    .min(SCORE_LIMIT.min, { message: "No puede ser negativa" })
    .max(SCORE_LIMIT.max, { message: "Valor demasiado alto" })
    .nullable()
    .optional(),
  feedback: z
    .string()
    .max(2000, { message: "Máximo 2000 caracteres" })
    .nullable()
    .optional(),
  evaluated_at: z.string().nullable().optional(),
});

/*
 * Matrícula y evaluación no se pueden cambiar: la API los descarta en el
 * update. Se muestran como texto de solo lectura.
 */
const enrollmentLabel = ref<string>("—");
const evaluationLabel = ref<string>("—");

const { loadingData, loadFailed, load } = useEditLoad(
  () => studentEvaluationService.edit(identifier.value),
  (resp) => {
    enrollmentLabel.value =
      [resp.studentName, resp.courseName].filter(Boolean).join(" · ") || "—";
    evaluationLabel.value =
      [resp.evaluationName, resp.offerName].filter(Boolean).join(" · ") || "—";

    initialValues.value = {
      enrollment_course_id: resp.enrollmentCourseId,
      course_evaluation_id: resp.courseEvaluationId,
      score: resp.score,
      feedback: resp.feedback,
      evaluated_at: resp.evaluatedAt,
    };
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar nota"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="studentEvaluations.list"
    :service="(body) => studentEvaluationService.update(identifier, body)"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="4"
    skeleton-textarea
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputTextCore
          :model-value="enrollmentLabel"
          label="Estudiante y curso"
          disabled
        />
        <InputTextCore
          :model-value="evaluationLabel"
          label="Evaluación"
          disabled
          hint-label="No se pueden cambiar una vez registrada la nota."
        />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputNumberCore
          v-model="fields.score.value"
          label="Nota"
          :min="SCORE_LIMIT.min"
          :max="SCORE_LIMIT.max"
          :min-fraction-digits="0"
          :max-fraction-digits="2"
          :invalid="!!errors.score"
          :message-error="errors.score"
        />
        <DatePicketCore
          v-model="fields.evaluated_at.value"
          label="Evaluado el"
          dayjs-format-value="YYYY-MM-DD"
          :invalid="!!errors.evaluated_at"
          :message-error="errors.evaluated_at"
        />
      </div>

      <TextAreaCore
        v-model="fields.feedback.value"
        label="Retroalimentación"
        :rows="3"
        :invalid="!!errors.feedback"
        :message-error="errors.feedback"
      />
    </template>
  </CrudForm>
</template>