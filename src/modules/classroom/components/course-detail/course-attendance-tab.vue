<script setup lang="ts">
import { computed } from "vue";
import { AulaCard, AulaEmpty, AulaPill, AulaProgress } from "../ui";
import { formatDate, formatPercent, formatTime } from "../../utils/format";
import type { StudentCourse } from "../../models/classroom.model";

const props = defineProps<{ course: StudentCourse }>();

/** Solo las dictadas tienen asistencia que mostrar. */
const doneSessions = computed(() =>
  props.course.sessions.filter((s) => s.isDone),
);

const markedSessions = computed(() =>
  doneSessions.value.filter((s) => s.attended !== null),
);
</script>

<template>
  <AulaCard v-if="markedSessions.length" class="mb-4">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p
          class="font-display text-4xl font-extrabold text-secondary-900 tracking-tight leading-none"
        >
          {{ formatPercent(course.attendancePercent) }}
        </p>
        <p class="text-adm-sm text-secondary-500 mt-1.5">
          {{ markedSessions.length }} de {{ doneSessions.length }} clases
          dictadas con registro
        </p>
      </div>
      <div class="flex gap-2">
        <AulaPill tone="success">
          {{ course.attendancePresent }} presente
        </AulaPill>
        <AulaPill tone="warning">
          {{ course.attendanceLate }} tardanza
        </AulaPill>
        <AulaPill tone="danger">
          {{ course.attendanceAbsent }} ausente
        </AulaPill>
      </div>
    </div>
    <AulaProgress
      :value="course.attendancePercent"
      tone="success"
      class="mt-4"
    />
    <p class="text-adm-sm text-secondary-400 mt-3">
      La tardanza cuenta como asistencia. Solo se consideran las clases que el
      docente ya marcó.
    </p>
  </AulaCard>

  <AulaCard v-if="markedSessions.length" pad="sm">
    <div
      v-for="session in markedSessions"
      :key="session.id"
      class="flex items-center justify-between gap-4 px-2 py-2.5 border-b border-line-soft last:border-0"
    >
      <div class="min-w-0">
        <p class="text-secondary-900 truncate">
          {{ session.name ?? "Sesión" }} · {{ session.topic ?? "—" }}
        </p>
        <p class="font-mono text-adm-xs text-secondary-400 mt-0.5">
          {{ formatDate(session.date, true) }}
          <template v-if="session.attendedAt">
            · entró {{ formatTime(session.attendedAt.split(" ")[1]) }}
          </template>
        </p>
      </div>
      <AulaPill :tone="session.attendedTone as never" size="sm">
        {{ session.attendedLabel }}
      </AulaPill>
    </div>
  </AulaCard>

  <AulaEmpty
    v-else
    title="Sin asistencia registrada"
    sub="Cuando el docente pase lista y cierre una clase, verás tu asistencia acá."
  />
</template>
