<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useAsyncLoad } from "@/shared/composables/useAsyncLoad";
import coordinatorService from "../../services/coordinator.service";
import type { TeacherLoadDTO } from "../../dto/coordinator.dto";
import {
  AulaCard,
  AulaEmpty,
  AulaLoadError,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
import CourseLine from "../../components/coordinator/course-line.vue";
import { formatPercent, joinMeta } from "../../utils/format";

/** La carga viene agrupada y ordenada por la API (`dashboard/teachers-load`). */
const { data, loading, failed, run } = useAsyncLoad(() =>
  coordinatorService.teachersLoad(),
);
const load = computed<TeacherLoadDTO[]>(() => data.value ?? []);

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

/** Las cuatro cifras de la carga, ya listas para pintar. */
const stats = (entry: TeacherLoadDTO) => [
  {
    label: entry.courses_count === 1 ? "Curso" : "Cursos",
    value: entry.courses_count,
  },
  { label: entry.students === 1 ? "Alumno" : "Alumnos", value: entry.students },
  { label: "Clases esta semana", value: entry.sessions_week },
  { label: "Asistencia", value: formatPercent(entry.attendance_percent) },
];

onMounted(run);
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="EQUIPO DOCENTE"
      title="Docentes"
      sub="Qué dicta cada docente, a qué horas y con cuántos alumnos: cursos asignados, clases semanales y asistencia promedio."
    />

    <AulaSkeleton v-if="loading" kind="table" :rows="4" />

    <AulaLoadError
      v-else-if="failed"
      title="No pudimos cargar a los docentes"
      @retry="run"
    />

    <template v-else>
      <div v-if="load.length" class="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
        <AulaCard v-for="entry in load" :key="entry.teacher_id">
          <div class="flex items-center gap-3">
            <span
              class="grid size-11 shrink-0 place-items-center rounded-full bg-surface-soft font-display text-adm-base font-bold text-primary-DEFAULT"
            >
              {{ initials(entry.name) }}
            </span>
            <p
              class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight"
            >
              {{ entry.name }}
            </p>
          </div>

          <dl
            class="grid grid-cols-2 sm:grid-cols-4 mt-4 rounded-xl border border-line bg-surface-page py-3 divide-x divide-line"
          >
            <div
              v-for="stat in stats(entry)"
              :key="stat.label"
              class="px-3 text-center"
            >
              <dd
                class="font-display text-2xl font-extrabold text-secondary-900"
              >
                {{ stat.value }}
              </dd>
              <dt class="mt-0.5 text-adm-sm text-secondary-500 leading-tight">
                {{ stat.label }}
              </dt>
            </div>
          </dl>

          <div class="mt-4 divide-y divide-line-soft">
            <CourseLine
              v-for="course in entry.courses"
              :key="course.offer_course_id"
              :course="course.course"
              :meta="
                joinMeta(
                  course.offer,
                  `${course.students} ${course.students === 1 ? 'alumno' : 'alumnos'}`,
                )
              "
              :schedules="course.schedules"
            />
          </div>
        </AulaCard>
      </div>

      <AulaEmpty
        v-else
        title="Sin docentes con carga asignada"
        sub="Ningún docente tiene cursos vigentes asignados."
      />

      <AulaNotice tone="info" class="mt-4">
        El directorio completo de docentes, con su especialidad y sus cursos
        asignados, se administra desde el panel.
      </AulaNotice>
    </template>
  </div>
</template>
