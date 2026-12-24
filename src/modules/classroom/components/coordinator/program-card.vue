<script setup lang="ts">
import { formatMoment } from "@/shared/utils/viewer-time";
import { AulaCard, AulaPill } from "../ui";
import type { ProgramDTO, QuotaCourseDTO } from "../../dto/coordinator.dto";
import { formatDate } from "../../utils/format";
import CourseLine from "./course-line.vue";

/** Un grupo con cada uno de sus cursos y si está listo para dictarse. */
defineProps<{ program: ProgramDTO }>();

const weightsLabel = (course: QuotaCourseDTO) =>
  course.weights_total === null
    ? "Sin evaluaciones"
    : `Pesos ${course.weights_total}%`;

const weightsTone = (course: QuotaCourseDTO) =>
  course.weights_total === null
    ? "neutral"
    : course.weights_ok
      ? "success"
      : "warning";
</script>

<template>
  <AulaCard>
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <span
          class="font-mono text-adm-xs text-secondary-400 tracking-[0.06em] uppercase"
        >
          {{ program.prefix ?? "Grupo" }}
        </span>
        <p
          class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mt-1"
        >
          {{ program.name }}
        </p>
        <p class="text-adm-sm text-secondary-500 mt-0.5">
          {{ program.enrolled }}
          {{ program.enrolled === 1 ? "matriculado" : "matriculados" }}
          <template v-if="program.closes_at">
            · matrícula cierra el
            {{
              formatMoment(program.closes_at_utc, program.closes_at, (day) =>
                formatDate(day, true),
              )
            }}</template
          >
        </p>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <AulaPill v-if="program.is_route" tone="info" size="sm">
          Línea de carrera · {{ program.courses.length }} cursos
        </AulaPill>
        <AulaPill v-else tone="neutral" size="sm"
          >Programa de un curso</AulaPill
        >
      </div>
    </div>

    <div
      v-if="program.courses.length"
      class="mt-4 pt-3 border-t border-line-soft divide-y divide-line-soft"
    >
      <CourseLine
        v-for="course in program.courses"
        :key="course.offer_course_id"
        :course="course.course"
        :teacher="course.teacher"
        :schedules="course.schedules"
        :start-date="course.start_date"
        :end-date="course.end_date"
      >
        <div class="mt-2 flex flex-wrap gap-1.5">
          <AulaPill
            :tone="course.sessions_count ? 'success' : 'warning'"
            size="sm"
          >
            {{
              course.sessions_count
                ? `${course.sessions_count} clases generadas`
                : "Sin clases generadas"
            }}
          </AulaPill>
          <AulaPill :tone="weightsTone(course) as never" size="sm">{{
            weightsLabel(course)
          }}</AulaPill>
        </div>
      </CourseLine>
    </div>
    <p
      v-else
      class="mt-4 pt-3 border-t border-line-soft text-adm-sm text-warning-DEFAULT"
    >
      Este grupo aún no tiene cursos asignados.
    </p>
  </AulaCard>
</template>
