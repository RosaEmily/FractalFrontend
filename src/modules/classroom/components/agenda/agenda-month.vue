<script setup lang="ts">
import type { Session } from "../../models/classroom.model";
import { AulaCard } from "../ui";
import { WEEKDAY_LABEL, WEEKDAY_ORDER } from "../../constants/labels";
import { agendaTone } from "../../constants/agenda";
import { formatTime, formatTimeRange, joinMeta } from "../../utils/format";

defineProps<{
  monthCells: {
    date: string;
    day: number;
    outside: boolean;
    isToday: boolean;
    sessions: Session[];
  }[];
}>();

defineEmits<{
  open: [session: Session];
  openDay: [date: string];
}>();
</script>

<template>
  <AulaCard class="overflow-hidden !p-0">
    <div class="overflow-x-auto"><div class="min-w-[40rem]">
    <div class="grid grid-cols-7 border-b border-line bg-surface-cream">
      <div
        v-for="key in WEEKDAY_ORDER"
        :key="key"
        class="px-2 py-2.5 text-center font-mono text-adm-xs tracking-[0.06em] text-secondary-400"
      >
        {{ (WEEKDAY_LABEL[key] ?? key).slice(0, 3).toUpperCase() }}
      </div>
    </div>

    <div class="grid grid-cols-7">
      <!--
        Cada celda es un día. Las de otro mes se atenúan pero se dibujan:
        quitarlas rompería la rejilla de 7 columnas.
      -->
      <div
        v-for="cell in monthCells"
        :key="cell.date"
        class="flex min-h-26 flex-col gap-1 border-l border-t border-line-soft p-1.5"
        :class="[
          cell.isToday
            ? 'bg-accent-soft/40'
            : cell.outside
              ? 'bg-surface-cream'
              : '',
          cell.outside ? 'opacity-50' : '',
        ]"
      >
        <span
          class="grid size-6 place-items-center rounded-full font-display text-adm-sm"
          :class="
            cell.isToday
              ? 'bg-primary-500 font-bold text-white'
              : 'font-semibold text-secondary-500'
          "
        >
          {{ cell.day }}
        </span>

        <!--
          Solo 2 clases por celda: con más, la fila crece y descuadra el
          mes. El resto se cuenta abajo, como en el diseño.
        -->
        <button
          v-for="session in cell.sessions.slice(0, 2)"
          :key="session.id"
          type="button"
          class="flex min-w-0 cursor-pointer items-center gap-1 rounded-adm-sm border-l-[0.1875rem] px-1.5 py-1 text-left text-caption transition-colors"
          :class="[
            agendaTone(session.courseName).event,
            session.isDone ? 'opacity-60' : '',
          ]"
          v-tooltip.top="
            joinMeta(
              session.courseName,
              session.offerName,
              session.topic ?? session.name,
              formatTimeRange(session.startTime, session.endTime),
            )
          "
          @click="$emit('open', session)"
        >
          <span
            v-if="session.startTime"
            class="shrink-0 font-mono text-secondary-500"
          >
            {{ formatTime(session.startTime) }}
          </span>
          <span class="truncate font-semibold text-secondary-900">
            {{ session.courseName }}
          </span>
        </button>

        <button
          v-if="cell.sessions.length > 2"
          type="button"
          class="cursor-pointer self-start rounded-adm-sm px-1 text-left font-mono text-adm-xs text-secondary-500 hover:bg-surface-cream hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-primary-500"
          v-tooltip.top="'Ver el día completo'"
          @click="$emit('openDay', cell.date)"
        >
          +{{ cell.sessions.length - 2 }} MÁS
        </button>
      </div>
    </div>
    </div></div>
  </AulaCard>
</template>
