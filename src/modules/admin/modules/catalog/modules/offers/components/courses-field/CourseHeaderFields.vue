<script setup lang="ts">
import {
  SelectCore,
  InputTextCore,
  InputNumberCore,
  DatePicketCore,
  ButtonCore,
} from "@/shared/components";
import type { OfferCourseItem } from "../../models/offer.model";
import type { Course } from "../../../courses/models/course.model";
import type { Teacher } from "../../../teachers/models/teacher.model";

defineProps<{
  item: OfferCourseItem;
  courseIndex: number;
  total: number;
  previousName?: string;
  courses: Course[];
  teachers: Teacher[];
  lockCourses: boolean;
  sequence: boolean;
  withDuration: boolean;
  enrollmentStartDate?: Date;
  linkNotice: string | null;
}>();

const emit = defineEmits<{
  patch: [patch: Partial<OfferCourseItem>];
  duration: [
    patch: Partial<Pick<OfferCourseItem, "durationValue" | "durationUnit">>,
  ];
  range: [value: unknown];
  recalcDates: [];
  copyLink: [];
  remove: [];
}>();

const DURATION_UNITS = [
  { label: "semanas", value: "weeks" },
  { label: "meses", value: "months" },
];

/**
 * El picker de rango trabaja con una tupla; el modelo guarda las dos fechas por
 * separado, que es lo que espera la API (`start_date` / `end_date`).
 *
 * Se devuelve `null` cuando no hay inicio: una tupla `[null, null]` deja el
 * campo con el texto de rango a medio escribir en vez del placeholder.
 */
const rangeOf = (item: OfferCourseItem): (string | null)[] | null =>
  item.startDate ? [item.startDate, item.endDate ?? null] : null;
</script>

<template>
  <div class="border-b border-line bg-admin-bg px-4 py-3">
    <div class="flex items-start gap-3">
      <div class="grid grid-cols-1 flex-1 gap-3 md:grid-cols-2">
        <!-- Curso fijado por el origen: se muestra, no se elige. -->
        <div v-if="lockCourses" class="md:col-span-2">
          <p
            v-if="sequence"
            class="font-mono text-adm-label uppercase tracking-[0.06em] text-secondary-400"
          >
            Curso {{ courseIndex + 1 }} de {{ total }}
          </p>
          <p class="font-display text-adm-md font-bold text-secondary-900">
            {{ item.name }}
          </p>
          <p
            v-if="sequence && courseIndex > 0"
            class="mt-0.5 text-adm-sm text-secondary-500"
          >
            Se habilita al aprobar: {{ previousName }}
          </p>
        </div>
        <SelectCore
          v-else
          :model-value="item.courseId"
          label="Curso"
          optionLabel="name"
          optionValue="id"
          placeholder="Seleccione el curso"
          filter
          filter-placeholder="Buscar curso…"
          :options="courses"
          @update:model-value="emit('patch', { courseId: $event })"
        />

        <SelectCore
          :model-value="item.teacherId"
          label="Docente"
          optionLabel="fullName"
          optionValue="documentNumber"
          placeholder="Seleccione el docente"
          filter
          filter-placeholder="Buscar docente…"
          :options="teachers"
          :class="lockCourses ? 'md:col-span-2' : ''"
          @update:model-value="emit('patch', { teacherId: $event })"
        />

        <!-- Duración: de ella salen las fechas del curso y de los siguientes. -->
        <div v-if="withDuration" class="grid grid-cols-[1fr_1.4fr] gap-2">
          <InputNumberCore
            :model-value="item.durationValue ?? null"
            label="Duración del curso"
            :min="1"
            :max="52"
            placeholder="9"
            @update:model-value="
              emit('duration', { durationValue: ($event as number | null) ?? null })
            "
          />
          <SelectCore
            :model-value="item.durationUnit ?? 'weeks'"
            label="Unidad"
            optionLabel="label"
            optionValue="value"
            :options="DURATION_UNITS"
            @update:model-value="
              emit('duration', { durationUnit: $event as 'weeks' | 'months' })
            "
          />
        </div>

        <!--
          Dictado como UN campo de rango: el picker no deja marcar un fin
          anterior al inicio. En el alta viene calculado; si se toca a mano
          queda "editado" y deja de recalcularse.
        -->
        <div :class="withDuration ? '' : 'md:col-span-2'">
          <DatePicketCore
            :model-value="rangeOf(item)"
            label="Dictado del curso"
            :hint-label="
              withDuration
                ? item.datesEdited
                  ? 'Editado a mano.'
                  : 'Calculado desde el inicio de clases y la duración.'
                : 'Del inicio al fin de clases.'
            "
            selection-mode="range"
            :number-of-months="2"
            dayjs-format-value="YYYY-MM-DD"
            dayjs-format-input="DD/MM/YYYY"
            :show-time="false"
            :min-date="enrollmentStartDate"
            @update:model-value="emit('range', $event)"
          />
          <ButtonCore
            v-if="withDuration && item.datesEdited"
            class="!w-auto mt-1"
            size="small"
            text
            label="Volver a calcular"
            @click="emit('recalcDates')"
          />
        </div>

        <div class="md:col-span-2">
          <InputTextCore
            :model-value="item.meetLink"
            label="Link de videoconferencia (opcional)"
            placeholder="https://meet.google.com/..."
            @update:model-value="emit('patch', { meetLink: $event })"
          />
          <div
            v-if="courseIndex === 0 && total > 1 && item.meetLink"
            class="mt-1 flex flex-wrap items-center gap-2"
          >
            <ButtonCore
              class="!w-auto"
              size="small"
              text
              label="Copiar a todos los cursos"
              @click="emit('copyLink')"
            />
            <span v-if="linkNotice" class="text-adm-sm text-secondary-500">
              {{ linkNotice }}
            </span>
          </div>
        </div>
      </div>

      <!-- Con los cursos fijados por el tipo, quitarlos rompería el
           programa respecto a su línea o su curso de origen. -->
      <ButtonCore
        v-if="!lockCourses"
        class="!w-auto mt-6 shrink-0"
        severity="danger"
        text
        label="Quitar"
        @click="emit('remove')"
      />
    </div>
  </div>
</template>
