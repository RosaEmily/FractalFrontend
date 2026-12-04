<script setup lang="ts">
import { useRouter } from "vue-router";
import type {
  TeacherCourseDTO,
  TeacherSessionDTO,
} from "../../dto/teacher.dto";
import { AulaCard, AulaPill } from "../ui";
import { formatDate, toDay, weekdayLabel } from "../../utils/format";

const props = defineProps<{
  sessions: TeacherSessionDTO[];
  today: string;
  courseOf: (offerCourseId: number | null) => TeacherCourseDTO | null;
}>();

const router = useRouter();

/** Columnas de "Próximas clases", tal cual el diseño (`teacher.jsx:73`). */
const UPCOMING_COLUMNS = "92px minmax(190px,1fr) 155px 115px 85px";

/**
 * Estado de la clase en la tabla de próximas.
 *
 * ⚠️ "Hoy" va en ROJO y es su propio estado, no un adorno sobre "Pendiente":
 * es la única fila sobre la que el docente tiene que actuar hoy mismo.
 */
type PillTone =
  "neutral" | "accent" | "success" | "warning" | "danger" | "info";

const sessionState = (
  session: TeacherSessionDTO,
): { label: string; tone: PillTone } => {
  if (session.status === 1) return { label: "Dictada", tone: "success" };
  if (toDay(session.session_date) === props.today)
    return { label: "Hoy", tone: "danger" };

  return { label: "Pendiente", tone: "neutral" };
};
</script>

<template>
  <h2
    class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mb-3"
  >
    Próximas clases que dictas
  </h2>
  <!--
    GRID con las columnas del diseño (`teacher.jsx:73`):
    `92px minmax(190px,1fr) 155px 115px 85px`. Con `<table>` el ancho
    sobrante se reparte entre las columnas sin ancho y "Sesión y tema"
    —que es la que debe crecer— queda igual que las demás.
  -->
  <AulaCard pad="none">
    <div class="overflow-x-auto">
      <div class="min-w-180">
        <div
          class="grid items-center gap-3.5 bg-surface-page px-[1.125rem] py-[0.813rem] font-mono text-[0.656rem] font-semibold uppercase tracking-[0.05em] text-secondary-400"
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
          class="adm-row grid w-full cursor-pointer items-center gap-3.5 border-t border-line-soft px-[1.125rem] py-[0.813rem] text-left"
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
              {{ courseOf(session.offer_course_id)?.offer_prefix ?? "" }}
            </span>
          </span>

          <span>
            <AulaPill :tone="sessionState(session).tone" size="sm">
              {{ sessionState(session).label }}
            </AulaPill>
          </span>

          <span class="font-mono text-adm-sm text-secondary-500">
            {{ courseOf(session.offer_course_id)?.students_count ?? "—" }}
          </span>
        </button>
      </div>
    </div>
  </AulaCard>
</template>
