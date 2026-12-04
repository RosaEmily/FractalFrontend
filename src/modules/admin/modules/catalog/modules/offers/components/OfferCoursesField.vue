<script setup lang="ts">
/**
 * Editor de los cursos de un programa: por cada curso, su docente, fechas y
 * uno o más horarios semanales. Es el shape que espera la API en
 * `courses[n][course_id|teacher_id|start_date|end_date|schedules[m]]`.
 *
 * Los `id` (de offer_course y de schedule) se conservan al editar: la API
 * hace upsert — con `id` actualiza, sin `id` crea.
 *
 * En el ALTA (`withDuration`) cada curso lleva su duración y sus fechas salen
 * en cascada desde el inicio de clases: el componente solo avisa con `recalc`
 * y el padre, que conoce ese inicio, recalcula.
 */
import { ButtonCore } from "@/shared/components";
import type { OfferCourseItem } from "../models/offer.model";
import type { Course } from "../../courses/models/course.model";
import type { Teacher } from "../../teachers/models/teacher.model";
import { useOfferCoursesField } from "../composables/useOfferCoursesField";
import {
  setScheduleDuration,
  setScheduleEnd,
  setScheduleStart,
} from "../utils/offer-form";
import CourseHeaderFields from "./courses-field/CourseHeaderFields.vue";
import CourseSchedules from "./courses-field/CourseSchedules.vue";

const model = defineModel<OfferCourseItem[]>({ default: () => [] });

const props = withDefaults(
  defineProps<{
    courses: Course[];
    teachers: Teacher[];
    invalid?: boolean;
    messageError?: string | null;
    /**
     * Los cursos del programa los define su tipo —los de la línea de carrera,
     * o el único curso elegido—, así que agregar o quitar filas a mano
     * desincronizaría el programa de su origen. Con esto el curso se muestra
     * como TEXTO, no como select.
     */
    lockCourses?: boolean;
    /** Línea de carrera: "Curso N de M" y "Se habilita al aprobar…". */
    sequence?: boolean;
    /** Alta: duración por curso y fechas calculadas en cascada. */
    withDuration?: boolean;
    /** Problemas por fila, para marcar cuál falla. */
    problems?: string[];
    /** Inicio de la matrícula: acota la fecha mínima de cada curso. */
    enrollmentStartDate?: Date;
  }>(),
  {
    lockCourses: false,
    sequence: false,
    withDuration: false,
    problems: () => [],
  },
);

const emit = defineEmits<{ recalc: [] }>();

const {
  setRange,
  recalcDates,
  setDuration,
  patchCourse,
  addCourse,
  removeCourse,
  addSchedule,
  copySchedule,
  removeSchedule,
  setDay,
  isCustom,
  openCustom,
  pickPreset,
  linkNotice,
  copyLinkToAll,
} = useOfferCoursesField(
  model,
  () => props.withDuration,
  () => emit("recalc"),
);
</script>

<template>
  <div class="space-y-3">
    <div
      v-if="!model.length"
      class="rounded-adm-sm border border-dashed border-line px-4 py-5 text-center text-adm-base text-secondary-400"
    >
      {{
        lockCourses
          ? "Elige el curso o la línea de carrera: sus cursos aparecen acá."
          : "Agrega los cursos de este programa para asignarles docente y horario."
      }}
    </div>

    <div
      v-for="(item, courseIndex) in model"
      :key="courseIndex"
      class="relative"
      :class="sequence ? 'pl-6' : ''"
    >
      <!-- Línea de tiempo de la secuencia: une cada curso con el siguiente. -->
      <template v-if="sequence">
        <span
          class="absolute left-[0.3125rem] top-4 size-3 rounded-full border-2 border-primary-500 bg-admin-bg"
        />
        <span
          v-if="courseIndex < model.length - 1"
          class="absolute left-[0.625rem] top-7 -bottom-3 w-px bg-line"
        />
      </template>

      <div class="overflow-hidden rounded-adm-sm border border-line">
        <CourseHeaderFields
          :item="item"
          :course-index="courseIndex"
          :total="model.length"
          :previous-name="model[courseIndex - 1]?.name"
          :courses="courses"
          :teachers="teachers"
          :lock-courses="lockCourses"
          :sequence="sequence"
          :with-duration="withDuration"
          :enrollment-start-date="enrollmentStartDate"
          :link-notice="linkNotice"
          @patch="patchCourse(item, $event)"
          @duration="setDuration(item, $event)"
          @range="setRange(item, $event)"
          @recalc-dates="recalcDates(item)"
          @copy-link="copyLinkToAll(item)"
          @remove="removeCourse(courseIndex)"
        />

        <CourseSchedules
          :item="item"
          :is-custom="isCustom"
          @day="setDay"
          @copy="(sc) => copySchedule(item, sc)"
          @remove="removeSchedule(item, $event)"
          @preset="pickPreset"
          @custom="openCustom"
          @start="setScheduleStart"
          @end="setScheduleEnd"
          @duration="setScheduleDuration"
          @add="addSchedule(item)"
        />
      </div>
    </div>

    <ButtonCore
      class="!w-auto"
      severity="secondary"
      outlined
      v-if="!lockCourses"
      label="Agregar curso"
      @click="addCourse"
    />

    <p v-if="messageError" class="text-adm-sm text-danger-DEFAULT">
      {{ messageError }}
    </p>
  </div>
</template>
