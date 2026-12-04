<script setup lang="ts">
import type { Session } from "../../models/classroom.model";
import { AulaCard, AulaEmpty, AulaPill } from "../ui";
import { formatDate, formatTimeRange, toDay } from "../../utils/format";

defineProps<{
  upcoming: [string, Session[]][];
  today: string;
}>();

defineEmits<{ open: [session: Session] }>();
</script>

<template>
  <AulaEmpty
    v-if="!upcoming.length"
    title="No tienes clases próximas"
    sub="Todas tus clases ya fueron dictadas."
  />

  <div v-for="[month, list] in upcoming" :key="month" class="mb-5">
    <h2
      class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em] mb-2"
    >
      {{ month }}
    </h2>
    <AulaCard pad="sm">
      <button
        v-for="session in list"
        :key="session.id"
        type="button"
        class="adm-row w-full flex items-center justify-between gap-4 px-2 py-2.5 border-b border-line-soft last:border-0 text-left cursor-pointer"
        @click="$emit('open', session)"
      >
        <div class="min-w-0">
          <p class="text-secondary-900 truncate">
            {{ session.name ?? "Sesión" }} · {{ session.topic ?? "—" }}
          </p>
          <p class="text-adm-sm text-secondary-500 truncate mt-0.5">
            {{ session.courseName }}
          </p>
        </div>
        <div class="text-right shrink-0">
          <div class="text-adm-sm text-secondary-900">
            {{ formatDate(session.date, true) }}
          </div>
          <div class="font-mono text-adm-xs text-secondary-400">
            {{ formatTimeRange(session.startTime, session.endTime) }}
          </div>
        </div>
        <AulaPill
          v-if="toDay(session.date) === today"
          tone="danger"
          size="sm"
        >
          Hoy
        </AulaPill>
      </button>
    </AulaCard>
  </div>
</template>
