<script setup lang="ts">
import { AulaCard, AulaEmpty, AulaPill } from "../ui";
import { formatDate, formatTimeRange, todayLocal } from "../../utils/format";
import { viewerSlot } from "@/shared/utils/viewer-time";
import type { ClassTodayDTO } from "../../dto/coordinator.dto";

defineProps<{ classes: ClassTodayDTO[] }>();

const STATE: Record<string, { label: string; tone: string }> = {
  done: { label: "Dictada", tone: "success" },
  in_progress: { label: "En curso", tone: "danger" },
};
const stateOf = (s: string) =>
  STATE[s] ?? { label: "Por dictar", tone: "neutral" };

/** Horas del navegador; si la clase cae en otro día que el suyo, se dice cuál. */
const when = (item: ClassTodayDTO) => {
  const slot = viewerSlot(item.starts_at, item.ends_at, {
    date: item.session_date,
    startTime: item.start_time,
    endTime: item.end_time,
  });
  const range = formatTimeRange(slot.startTime, slot.endTime);

  return item.starts_at && slot.date !== todayLocal()
    ? `${formatDate(slot.date)} ${range}`
    : range;
};

const teacherName = (item: ClassTodayDTO) =>
  [item.teacher_first_name, item.teacher_last_name].filter(Boolean).join(" ") ||
  "Sin docente";
</script>

<template>
  <AulaCard v-if="classes.length" pad="sm">
    <div
      v-for="item in classes"
      :key="item.id"
      class="flex items-center gap-3 px-2 py-3 border-b border-line-soft last:border-0"
    >
      <div
        class="w-20 shrink-0 rounded-lg bg-surface-page border border-line-soft px-2 py-1.5 text-center font-mono text-adm-xs text-secondary-600"
      >
        {{ when(item) }}
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-secondary-900 truncate">
          {{ item.course_name
          }}<span v-if="item.topic"> · {{ item.topic }}</span>
        </p>
        <p class="text-adm-sm text-secondary-500 truncate mt-0.5">
          {{ item.offer_name }} · {{ teacherName(item) }}
        </p>
      </div>
      <AulaPill :tone="stateOf(item.state).tone as never" size="sm">
        {{ stateOf(item.state).label }}
      </AulaPill>
    </div>
  </AulaCard>
  <AulaEmpty
    v-else
    title="Sin clases hoy"
    sub="Cuando haya sesiones programadas para hoy aparecerán aquí."
  />
</template>
