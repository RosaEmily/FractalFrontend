<script setup lang="ts">
import type { StudentSessionDetail } from "../../models/classroom.model";
import { formatDate, formatTime } from "../../utils/format";
import { AulaCard, AulaPill } from "../ui";

/** Clase dictada: lo relevante pasa a ser la asistencia. */
defineProps<{ session: StudentSessionDetail["session"] }>();
</script>

<template>
  <AulaCard class="mb-5">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <span
          class="font-mono text-adm-xs text-secondary-400 tracking-[0.06em] uppercase"
        >
          Clase dictada
        </span>
        <p class="text-adm-base text-secondary-500 mt-2">
          El docente cerró esta clase y registró la asistencia.
        </p>
      </div>
      <div class="text-right">
        <span
          class="font-mono text-adm-xs text-secondary-400 uppercase block mb-1"
        >
          Mi asistencia
        </span>
        <AulaPill
          v-if="session.attendedLabel"
          :tone="session.attendedTone as never"
        >
          {{ session.attendedLabel }}
        </AulaPill>
        <span v-else class="text-adm-sm text-secondary-400">
          Sin registro
        </span>
      </div>
    </div>
    <p
      v-if="session.attendedAt"
      class="font-mono text-adm-xs text-secondary-400 mt-3 pt-3 border-t border-line-soft"
    >
      REGISTRADA EL {{ formatDate(session.attendedAt, true) }} A LAS
      {{ formatTime(String(session.attendedAt).split(" ")[1]) }}
    </p>
  </AulaCard>
</template>
