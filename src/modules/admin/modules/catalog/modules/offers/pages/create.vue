<script setup lang="ts">
import { SelectCore } from "@/shared/components";
import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import ModeToggle from "@/modules/admin/components/ui/mode-toggle.vue";
import StepCard from "../components/StepCard.vue";
import OfferCourseTimeline from "../components/OfferCourseTimeline.vue";
import ProgramSummary from "../components/ProgramSummary.vue";
import OfferFormHeader from "../components/form/OfferFormHeader.vue";
import OfferOriginCard from "../components/form/OfferOriginCard.vue";
import OfferCohortFields from "../components/form/OfferCohortFields.vue";
import OfferCalendarFields from "../components/form/OfferCalendarFields.vue";
import { offerFormSchema as formSchema } from "../utils/offer-form-schema";
import { useOfferCreateForm } from "../composables/useOfferCreateForm";

const {
  TYPE_OPTIONS, selectedType, isLearningPath, originId, originName, originImage, image,
  classStart, enrollmentDaysBefore, enrollmentDaysOpen, enrollmentOpen, enrollmentClose,
  advancedOpen, courseItems, courses, teachers, learningPaths, loadingLookups, currencies, initialValues,
  courseProblems, classStartError, currencySymbol, plan, onSubmit,
  onTypeChange, onOriginPick, onField, onClassStart, onDaysBefore, recalc,
} = useOfferCreateForm();

</script>

<template>
  <CrudForm
    bare
    title="Crear programa"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="offers.list"
    :service="onSubmit"
  >
    <template #default="{ fields, errors, submit, loading }">
      <OfferFormHeader title="Crear programa" />

      <div class="flex flex-col items-start gap-6 lg:flex-row">
        <div class="flex w-full min-w-0 flex-1 flex-col gap-5">
          <!-- 1 · ORIGEN -->
          <StepCard step="1" title="Origen">
            <ModeToggle
              class="self-start"
              :model-value="selectedType"
              :options="TYPE_OPTIONS"
              @update:model-value="onTypeChange($event, fields)"
            />
            <SelectCore
              :key="selectedType"
              :model-value="originId"
              filter
              :filter-placeholder="isLearningPath ? 'Buscar línea de carrera…' : 'Buscar curso…'"
              :placeholder="isLearningPath ? 'Buscar línea de carrera…' : 'Buscar curso…'"
              optionLabel="name"
              optionValue="id"
              :options="isLearningPath ? learningPaths : courses"
              :loading="loadingLookups"
              :invalid="!!errors.learning_path_id"
              :message-error="errors.learning_path_id"
              @update:model-value="onOriginPick($event, fields)"
            />
            <OfferOriginCard
              v-if="originName"
              :image="originImage"
              :name="originName"
              :detail="isLearningPath ? `${courseItems.length} cursos en secuencia fija` : 'Curso individual'"
            />
          </StepCard>

          <div
            v-if="!originName"
            class="rounded-adm-lg border-[1.5px] border-dashed border-line bg-surface-paper px-6 py-15 text-center text-adm-base text-secondary-400"
          >
            Elige un curso o una línea de carrera arriba para continuar.
          </div>

          <template v-else>
            <!-- 2 · DATOS DE LA COHORTE -->
            <StepCard step="2" title="Datos de la cohorte">
              <OfferCohortFields
                v-model:advanced-open="advancedOpen"
                :fields="fields"
                :errors="errors"
                :currencies="currencies"
                :current-image="originImage"
                :image-hint="
                  originImage && !image
                    ? 'Se reusa la imagen del origen. Sube una si quieres cambiarla.'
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
                closes-day-before
                :class-start="classStart"
                :class-start-error="classStartError"
                :enrollment-open="enrollmentOpen"
                :enrollment-close="enrollmentClose"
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
          </template>
        </div>

        <!-- RESUMEN -->
        <div v-if="originName" class="w-full shrink-0 lg:sticky lg:top-5 lg:w-80">
          <ProgramSummary
            :name="String(fields.name.value ?? originName)"
            :items="courseItems"
            :plan="plan"
            :min-students="(fields.min_students.value as number | null) ?? null"
            :max-students="(fields.max_students.value as number | null) ?? null"
            :price="(fields.price.value as number | null) ?? null"
            :currency-symbol="currencySymbol(fields.currency_id.value)"
            :class-start="classStart"
            :enrollment-start="enrollmentOpen"
            :enrollment-end="enrollmentClose"
            :loading="loading"
            :problems="courseProblems"
            @submit="submit()"
          />
        </div>
      </div>
    </template>
  </CrudForm>
</template>
