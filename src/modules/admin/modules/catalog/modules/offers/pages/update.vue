<script setup lang="ts">
import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import BulkLoadError from "@/modules/admin/components/ui/bulk-load-error.vue";
import FormSkeleton from "@/modules/admin/components/ui/form-skeleton.vue";
import StepCard from "../components/StepCard.vue";
import OfferCourseTimeline from "../components/OfferCourseTimeline.vue";
import ProgramSummary from "../components/ProgramSummary.vue";
import OfferFormHeader from "../components/form/OfferFormHeader.vue";
import OfferOriginCard from "../components/form/OfferOriginCard.vue";
import OfferCohortFields from "../components/form/OfferCohortFields.vue";
import OfferCalendarFields from "../components/form/OfferCalendarFields.vue";
import { offerFormSchema as formSchema } from "../utils/offer-form-schema";
import { dayOf } from "../utils/offer-form";
import { useOfferUpdateForm } from "../composables/useOfferUpdateForm";

const {
  loadingData, loadFailed, loadAll, isLearningPath, currentImage, image, advancedOpen, enrollmentDaysOpen,
  enrollmentDaysBefore, classStart, classStartError, initialValues, originName,
  courseItems, teachers, currencies, courseProblems, currencySymbol, plan,
  onSubmit, onField, onClassStart, onDaysBefore, recalc,
} = useOfferUpdateForm();

</script>

<template>
  <CrudForm
    bare
    title="Editar programa"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="offers.list"
    :service="onSubmit"
  >
    <template #default="{ fields, errors, submit, loading }">
      <OfferFormHeader title="Editar programa" />

      <FormSkeleton v-if="loadingData" :fields="6" />

      <BulkLoadError
        v-else-if="loadFailed"
        message="No pudimos cargar el programa."
        @retry="loadAll"
      />

      <div v-else class="flex flex-col items-start gap-6 lg:flex-row">
        <div class="flex w-full min-w-0 flex-1 flex-col gap-5">
          <!-- 1 · ORIGEN (fijo al editar) -->
          <StepCard step="1" title="Origen">
            <OfferOriginCard
              :image="currentImage"
              :name="originName || '—'"
              :detail="isLearningPath ? `Línea de carrera · ${courseItems.length} cursos` : 'Curso individual'"
            />
          </StepCard>

          <!-- 2 · DATOS DE LA COHORTE -->
          <StepCard step="2" title="Datos de la cohorte">
            <OfferCohortFields
              v-model:advanced-open="advancedOpen"
              :fields="fields"
              :errors="errors"
              :currencies="currencies"
              :current-image="currentImage"
              :image-hint="
                currentImage && !image
                  ? 'Se mantiene la imagen actual. Sube una si quieres cambiarla.'
                  : 'JPG, PNG o WEBP. Máximo 500 KB.'
              "
              @field="(key, value) => onField(key, value, fields)"
              @image="(file) => (image = file)"
            />
          </StepCard>

          <!-- 3 · CALENDARIO -->
          <StepCard step="3" title="Calendario">
            <OfferCalendarFields
              v-model:days-open="enrollmentDaysOpen"
              :class-start="classStart"
              :class-start-error="classStartError"
              :enrollment-open="dayOf(fields.enrollment_start_date!.value as string)"
              :enrollment-close="dayOf(fields.enrollment_end_date!.value as string)"
              :days-before="enrollmentDaysBefore"
              :last-class="plan?.lastClass ?? null"
              :weeks="plan?.weeks ?? null"
              :field-error="errors.enrollment_start_date || errors.enrollment_end_date"
              @class-start="onClassStart($event, fields)"
              @days-before="onDaysBefore($event, fields)"
            />
          </StepCard>

          <!-- 4 · CURSOS -->
          <StepCard step="4" :title="isLearningPath ? 'Cursos de la línea' : 'Curso'">
            <OfferCourseTimeline
              v-model="courseItems"
              :teachers="teachers"
              :warnings="plan?.courses.map((c) => c.warnings) ?? []"
              @recalc="recalc(fields)"
            />
          </StepCard>
        </div>

        <!-- RESUMEN -->
        <div class="w-full shrink-0 lg:sticky lg:top-5 lg:w-80">
          <ProgramSummary
            :name="String(fields.name.value ?? originName)"
            :items="courseItems"
            :plan="plan"
            :min-students="(fields.min_students.value as number | null) ?? null"
            :max-students="(fields.max_students.value as number | null) ?? null"
            :price="(fields.price.value as number | null) ?? null"
            :currency-symbol="currencySymbol(fields.currency_id.value)"
            :enrollment-start="dayOf(fields.enrollment_start_date.value as string)"
            :enrollment-end="dayOf(fields.enrollment_end_date.value as string)"
            :loading="loading"
            :problems="courseProblems"
            submit-label="Guardar cambios"
            @submit="submit()"
          />
        </div>
      </div>
    </template>
  </CrudForm>
</template>
