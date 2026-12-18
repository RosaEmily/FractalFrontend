<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiCalendarBlankOutline } from "@mdi/js";
import type { StudentSessionDetail } from "../../models/classroom.model";
import {
  formatDate,
  formatTimeRange,
  weekdayLabel,
} from "../../utils/format";
import { AulaCard } from "../ui";

/** Datos de la sesión y acceso al curso. */
defineProps<{
  session: StudentSessionDetail["session"];
  course: StudentSessionDetail["course"] | null;
}>();
const emit = defineEmits<{ (e: "open-course"): void }>();
</script>

<template>
  <AulaCard pad="sm">
    <p
      class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em] px-2 pt-1 pb-2"
    >
      Datos de la clase
    </p>
    <dl class="text-adm-sm">
      <div
        v-for="row in [
          { label: 'Curso', value: session.courseName ?? '—' },
          { label: 'Programa', value: session.offerName ?? '—' },
          { label: 'Docente', value: course?.teacherName ?? '—' },
          {
            label: 'Fecha',
            value: `${weekdayLabel(session.date)} ${formatDate(session.date, true)}`,
          },
          {
            label: 'Horario',
            value: formatTimeRange(session.startTime, session.endTime),
          },
          { label: 'Estado', value: session.isDone ? 'Dictada' : 'Pendiente' },
        ]"
        :key="row.label"
        class="flex items-start justify-between gap-3 px-2 py-2 border-t border-line-soft"
      >
        <dt class="text-secondary-500 shrink-0">{{ row.label }}</dt>
        <dd class="text-secondary-900 text-right">{{ row.value }}</dd>
      </div>
    </dl>
    <div
      v-if="course"
      class="flex items-center gap-1.5 px-2 pt-3 mt-1 border-t border-line-soft"
    >
      <HeroCore
        :path="mdiCalendarBlankOutline"
        class="size-3.5 text-secondary-400"
      />
      <button
        type="button"
        class="text-adm-sm text-primary-500 cursor-pointer"
        @click="emit('open-course')"
      >
        Ir al curso
      </button>
    </div>
  </AulaCard>
</template>
