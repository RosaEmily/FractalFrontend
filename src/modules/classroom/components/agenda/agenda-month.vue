<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiChevronLeft, mdiChevronRight } from "@mdi/js";
import type { Session } from "../../models/classroom.model";
import { AulaCard } from "../ui";
import { WEEKDAY_LABEL, WEEKDAY_ORDER } from "../../constants/labels";
import { formatTimeRange, joinMeta } from "../../utils/format";

defineProps<{
  rangeLabel: string;
  monthCells: {
    date: string;
    day: number;
    outside: boolean;
    isToday: boolean;
    sessions: Session[];
  }[];
}>();

defineEmits<{
  shift: [months: number];
  open: [session: Session];
}>();
</script>

<template>
  <div class="flex items-center justify-between mb-3">
    <div class="flex items-center gap-1">
      <button
        type="button"
        class="adm-icon-btn"
        aria-label="Mes anterior"
        @click="$emit('shift', -1)"
      >
        <HeroCore :path="mdiChevronLeft" class="size-4 text-secondary-500" />
      </button>
      <button
        type="button"
        class="adm-icon-btn"
        aria-label="Mes siguiente"
        @click="$emit('shift', 1)"
      >
        <HeroCore :path="mdiChevronRight" class="size-4 text-secondary-500" />
      </button>
    </div>
    <span class="text-adm-sm font-semibold text-secondary-900 capitalize">
      {{ rangeLabel }}
    </span>
  </div>

  <AulaCard class="overflow-hidden !p-0">
    <div class="grid grid-cols-7 border-b border-line bg-surface-cream">
      <div
        v-for="key in WEEKDAY_ORDER"
        :key="key"
        class="px-2 py-2.5 text-center font-mono text-[0.594rem] tracking-[0.06em] text-secondary-400"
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
        class="flex min-h-[6.5rem] flex-col gap-1 border-l border-t border-line-soft p-1.5"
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
          class="font-display text-adm-sm"
          :class="
            cell.isToday
              ? 'font-extrabold text-primary-600'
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
          class="truncate rounded-adm-sm bg-accent-soft px-1.5 py-1 text-left text-[0.688rem] font-semibold text-primary-600 cursor-pointer"
          :class="{ 'opacity-60': session.isDone }"
          :title="
            joinMeta(
              session.topic ?? session.name,
              formatTimeRange(session.startTime, session.endTime),
            )
          "
          @click="$emit('open', session)"
        >
          {{ session.topic ?? session.name }}
        </button>

        <span
          v-if="cell.sessions.length > 2"
          class="font-mono text-[0.594rem] text-secondary-400"
        >
          +{{ cell.sessions.length - 2 }} MÁS
        </span>
      </div>
    </div>
  </AulaCard>
</template>
