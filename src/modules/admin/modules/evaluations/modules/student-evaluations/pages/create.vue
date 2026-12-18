<script setup lang="ts">
import { z } from "zod";
import { computed, ref } from "vue";
import { FilterMatchMode } from "@primevue/core";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import ModeToggle from "@/modules/admin/components/ui/mode-toggle.vue";
import CreateBulk from "./create-bulk.vue";
import {
  InputNumberCore,
  SelectCore,
  TextAreaCore,
  DatePicketCore,
} from "@/shared/components";
import EnrollmentCourseSelect from "@/modules/admin/components/ui/enrollment-course-select.vue";
import { SCORE_LIMIT } from "@/modules/admin/constants/numeric-limits";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import studentEvaluationService from "../services/student-evaluation.service";
import courseEvaluationService from "../../course-evaluations/services/course-evaluation.service";
import enrollmentService from "@/modules/admin/modules/enrollments/modules/enrollments/services/enrollment.service";
import { todayIso } from "@/shared/utils/catalog-ux";
import type { CourseEvaluation } from "../../course-evaluations/models/course-evaluation.model";
import type { StudentEvaluationBodyDTO } from "../dto/student-evaluation.dto";

const initialValues = ref<StudentEvaluationBodyDTO>({
  enrollment_course_id: null,
  course_evaluation_id: null,
  score: null,
  feedback: null,
  evaluated_at: todayIso(),
});

/** Evaluaciones del curso de la matrícula elegida (vacío hasta elegirla). */
const evaluations = ref<CourseEvaluation[]>([]);
const loadingEvaluations = ref(false);
/** Nota máxima de la evaluación elegida; limita y rotula el campo de nota. */
const maxScore = ref<number | null>(null);

const scoreMax = computed(() => maxScore.value ?? SCORE_LIMIT.max);

/** Curso del programa de un curso de matrícula: solo viaja dentro de las matrículas. */
const offerCourseOf = async (
  enrollmentCourseId: number,
): Promise<number | null> => {
  const enrollments = await enrollmentService.all();
  for (const enrollment of enrollments) {
    const course = enrollment.courses.find((c) => c.id === enrollmentCourseId);
    if (course) return course.offerCourseId;
  }
  return null;
};

const latest = useLatestRequest();

const onEnrollmentCourseChange = async (
  enrollmentCourseId: number | null,
  evaluation: { value: number | null },
) => {
  const isCurrent = latest.begin();
  evaluations.value = [];
  maxScore.value = null;
  evaluation.value = null;
  loadingEvaluations.value = false;
  if (!enrollmentCourseId) return;

  loadingEvaluations.value = true;
  try {
    const offerCourseId = await offerCourseOf(enrollmentCourseId);
    if (!isCurrent()) return;
    if (offerCourseId) {
      const result = await courseEvaluationService.all({
        filters: {
          offer_course_id: {
            value: offerCourseId,
            matchMode: FilterMatchMode.EQUALS,
          },
        },
      });
      if (!isCurrent()) return;
      evaluations.value = result;
    }
  } catch {
    if (isCurrent()) evaluations.value = [];
  } finally {
    if (isCurrent()) loadingEvaluations.value = false;
  }
};

const onEvaluationChange = (evaluationId: number | null) => {
  maxScore.value =
    evaluations.value.find((e) => e.id === evaluationId)?.maxScore ?? null;
};

/* Individual / Masivo comparten la ruta `create`: son formularios distintos. */
const MODE_OPTIONS = [
  { value: "individual", label: "Un estudiante" },
  { value: "bulk", label: "Varios cursos" },
];

const mode = ref<string>("individual");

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
</script>

<template>
  <CreateBulk v-if="mode === 'bulk'" v-model:mode="mode" />

  <CrudForm
    v-else
    title="Registrar nota"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="studentEvaluations.list"
    :service="(body) => studentEvaluationService.create(body)"
  >
    <template #default="{ fields, errors }">
      <ModeToggle v-model="mode" :options="MODE_OPTIONS" />

      <EnrollmentCourseSelect
        v-model="fields.enrollment_course_id.value"
        :invalid="!!errors.enrollment_course_id"
        :message-error="errors.enrollment_course_id"
        @update:model-value="
          onEnrollmentCourseChange($event, fields.course_evaluation_id)
        "
      />

      <SelectCore
        v-model="fields.course_evaluation_id.value"
        label="Evaluación"
        required
        filter
        option-label="name"
        option-value="id"
        :placeholder="
          fields.enrollment_course_id.value
            ? 'Selecciona una evaluación'
            : 'Elige el curso de la matrícula primero'
        "
        :options="evaluations"
        :loading="loadingEvaluations"
        @update:model-value="onEvaluationChange($event as number | null)"
        :invalid="!!errors.course_evaluation_id"
        :message-error="errors.course_evaluation_id"
      />

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputNumberCore
          v-model="fields.score.value"
          label="Nota"
          :min="SCORE_LIMIT.min"
          :max="scoreMax"
          :suffix="maxScore !== null ? ` / ${maxScore}` : undefined"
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
