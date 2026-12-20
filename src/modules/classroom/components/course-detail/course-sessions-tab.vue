<script setup lang="ts">
import { AulaCard, AulaEmpty, AulaPill } from "../ui";
import { formatDate, formatTimeRange } from "../../utils/format";
import type { StudentCourse } from "../../models/classroom.model";

defineProps<{ course: StudentCourse }>();
defineEmits<{ open: [sessionId: number] }>();
</script>

<template>
  <AulaCard v-if="course.sessions.length" pad="sm">
    <div class="overflow-x-auto">
      <table class="w-full min-w-160 text-adm-base">
        <thead>
          <tr
            class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em]"
          >
            <th class="text-left px-2 py-2 font-medium">Fecha</th>
            <th class="text-left px-2 py-2 font-medium">Sesión y tema</th>
            <th class="text-left px-2 py-2 font-medium">Estado</th>
            <th class="text-left px-2 py-2 font-medium">Mi asistencia</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="session in course.sessions"
            :key="session.id"
            class="adm-row border-t border-line-soft cursor-pointer"
            @click="$emit('open', session.id)"
          >
            <td class="px-2 py-2.5 whitespace-nowrap">
              <div class="text-secondary-900">
                {{ formatDate(session.date) }}
              </div>
              <div class="font-mono text-adm-xs text-secondary-400">
                {{ formatTimeRange(session.startTime, session.endTime) }}
              </div>
            </td>
            <td class="px-2 py-2.5">
              <div class="text-secondary-900">
                {{ session.name ?? "Sesión" }}
              </div>
              <div class="text-adm-sm text-secondary-500">
                {{ session.topic ?? "—" }}
              </div>
            </td>
            <td class="px-2 py-2.5">
              <AulaPill
                :tone="session.isDone ? 'success' : 'neutral'"
                size="sm"
              >
                {{ session.isDone ? "Dictada" : "Pendiente" }}
              </AulaPill>
            </td>
            <td class="px-2 py-2.5">
              <AulaPill
                v-if="session.attendedLabel"
                :tone="session.attendedTone as never"
                size="sm"
              >
                {{ session.attendedLabel }}
              </AulaPill>
              <span v-else class="text-secondary-400">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </AulaCard>

  <AulaEmpty
    v-else
    title="Aún no hay clases generadas"
    :sub="`El horario es ${course.scheduleText || 'por definir'}. Las clases se publican cuando coordinación las genera.`"
  />
</template>
