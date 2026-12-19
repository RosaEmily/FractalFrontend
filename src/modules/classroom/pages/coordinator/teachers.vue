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
import { formatPercent, joinMeta } from "../../utils/format";

/** La carga viene agrupada y ordenada por la API (`dashboard/teachers-load`). */
const { data, loading, failed, run } = useAsyncLoad(() =>
  coordinatorService.teachersLoad(),
);
const load = computed<TeacherLoadDTO[]>(() => data.value ?? []);

onMounted(run);
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="EQUIPO DOCENTE"
      title="Docentes"
      sub="Carga por docente: cursos asignados, alumnos a cargo, clases semanales y asistencia promedio."
    />

    <AulaSkeleton v-if="loading" kind="table" :rows="4" />

    <AulaLoadError
      v-else-if="failed"
      title="No pudimos cargar a los docentes"
      @retry="run"
    />

    <template v-else>
      <AulaCard v-if="load.length" pad="sm">
        <div
          v-for="entry in load"
          :key="entry.teacher_id"
          class="px-2 py-3 border-b border-line-soft last:border-0"
        >
          <div class="flex items-center justify-between gap-3">
            <p class="font-display text-adm-base font-bold text-secondary-900">
              {{ entry.name }}
            </p>
            <span class="font-mono text-adm-xs text-secondary-400 uppercase">
              {{ entry.courses_count }}
              {{ entry.courses_count === 1 ? "curso" : "cursos" }} ·
              {{ entry.students }}
              {{ entry.students === 1 ? "alumno" : "alumnos" }} ·
              {{ entry.sessions_week }}
              {{ entry.sessions_week === 1 ? "clase" : "clases" }} esta semana
              · asistencia {{ formatPercent(entry.attendance_percent) }}
            </span>
          </div>
          <p
            v-for="course in entry.courses"
            :key="course.offer_course_id"
            class="text-adm-sm text-secondary-500 mt-1"
          >
            {{
              joinMeta(
                course.course,
                course.offer,
                `${course.students} ${course.students === 1 ? "alumno" : "alumnos"}`,
              )
            }}
          </p>
        </div>
      </AulaCard>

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
