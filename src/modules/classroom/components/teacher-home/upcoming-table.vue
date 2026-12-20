<script setup lang="ts">
import { useRouter } from "vue-router";
import type { TeacherSessionDTO } from "../../dto/teacher.dto";
import { AulaCard, AulaPill } from "../ui";
import { formatDate, weekdayLabel } from "../../utils/format";
import { sessionListState } from "../../utils/teacher-labels";

defineProps<{ sessions: TeacherSessionDTO[] }>();

const router = useRouter();

/** Columnas de "Próximas clases", tal cual el diseño (`teacher.jsx:73`). */
const UPCOMING_COLUMNS =
  "5.75rem minmax(11.875rem,1fr) 9.6875rem 7.1875rem 5.3125rem";
</script>

<template>
  <h2
    class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mb-3"
  >
    Próximas clases que dictas
  </h2>
  <!--
    GRID con las columnas del diseño (`teacher.jsx:73`):
    `5.75rem minmax(11.875rem,1fr) 9.6875rem 7.1875rem 5.3125rem`. Con `<table>` el ancho
    sobrante se reparte entre las columnas sin ancho y "Sesión y tema"
    —que es la que debe crecer— queda igual que las demás.
  -->
  <AulaCard pad="none">
    <div class="overflow-x-auto">
      <div class="min-w-180">
        <div
          class="grid items-center gap-3.5 bg-surface-page px-4.5 py-3.25 font-mono text-[0.656rem] font-semibold uppercase tracking-[0.05em] text-secondary-400"
          :style="{ gridTemplateColumns: UPCOMING_COLUMNS }"
        >
          <span>Fecha</span>
          <span>Sesión y tema</span>
          <span>Curso</span>
          <span>Estado</span>
          <span>Alumnos</span>
        </div>

        <button
          v-for="session in sessions"
          :key="session.id"
          type="button"
          class="adm-row grid w-full cursor-pointer items-center gap-3.5 border-t border-line-soft px-4.5 py-3.25 text-left"
          :style="{ gridTemplateColumns: UPCOMING_COLUMNS }"
          @click="
            router.push({
              name: 'classroom-teacher-sessions',
              query: { course: session.offer_course_id },
            })
          "
        >
          <span class="min-w-0">
            <span
              class="block font-display text-adm-base font-bold text-secondary-900"
            >
              {{ formatDate(session.session_date) }}
            </span>
            <span
              class="block font-mono text-adm-xs uppercase text-secondary-400"
            >
              {{ weekdayLabel(session.session_date).slice(0, 3) }}
              {{ (session.start_time ?? "").slice(0, 5) }}
            </span>
          </span>

          <span class="min-w-0">
            <span class="block truncate font-semibold text-secondary-900">
              {{ session.topic ?? "—" }}
            </span>
            <span class="block truncate text-adm-sm text-secondary-400">
              {{ session.name ?? "Sesión" }}
            </span>
          </span>

          <span class="min-w-0">
            <span class="block truncate text-adm-sm text-secondary-500">
              {{ session.course_name }}
            </span>
            <span
              class="block truncate font-mono text-adm-xs text-secondary-400"
            >
              {{ session.offer_prefix ?? "" }}
            </span>
          </span>

          <span>
            <AulaPill :tone="sessionListState(session).tone" size="sm">
              {{ sessionListState(session).label }}
            </AulaPill>
          </span>

          <span class="font-mono text-adm-sm text-secondary-500">
            {{ session.students_count ?? "—" }}
          </span>
        </button>
      </div>
    </div>
  </AulaCard>
</template>
