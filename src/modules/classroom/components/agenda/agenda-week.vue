<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiChevronLeft, mdiChevronRight } from "@mdi/js";
import type { Session } from "../../models/classroom.model";
import { AulaCard } from "../ui";
import { PX_PER_HOUR } from "../../composables/useStudentAgenda";
import { addDays, formatDate } from "../../utils/format";

defineProps<{
  weekStart: string;
  today: string;
  weekDays: { key: string; label: string; date: string }[];
  hours: number[];
  byDay: Map<string, Session[]>;
  blockStyle: (session: Session) => { top: string; height: string } | null;
}>();

defineEmits<{
  shift: [weeks: number];
  today: [];
  open: [session: Session];
}>();
</script>

<template>
  <div class="flex items-center justify-between mb-3">
    <div class="flex items-center gap-1">
      <button
        type="button"
        class="adm-icon-btn"
        aria-label="Semana anterior"
        @click="$emit('shift', -1)"
      >
        <HeroCore :path="mdiChevronLeft" class="size-4 text-secondary-500" />
      </button>
      <button
        type="button"
        class="adm-icon-btn"
        aria-label="Semana siguiente"
        @click="$emit('shift', 1)"
      >
        <HeroCore :path="mdiChevronRight" class="size-4 text-secondary-500" />
      </button>
      <button
        type="button"
        class="px-2.5 py-1 rounded-adm-sm text-adm-sm text-secondary-500 cursor-pointer"
        @click="$emit('today')"
      >
        Hoy
      </button>
    </div>
    <span class="font-mono text-adm-xs text-secondary-400 uppercase">
      {{ formatDate(weekStart) }} —
      {{ formatDate(addDays(weekStart, 6), true) }}
    </span>
  </div>

  <AulaCard pad="sm">
    <div class="overflow-x-auto">
      <div class="min-w-200">
        <!-- Cabecera de días -->
        <div class="grid grid-cols-[3.5rem_repeat(7,1fr)] border-b border-line">
          <div />
          <div
            v-for="day in weekDays"
            :key="day.key"
            class="px-2 py-2 text-center"
            :class="day.date === today ? 'bg-accent-soft rounded-adm-sm' : ''"
          >
            <div
              class="font-mono text-adm-xs uppercase tracking-[0.06em]"
              :class="
                day.date === today ? 'text-primary-500' : 'text-secondary-400'
              "
            >
              {{ day.label.slice(0, 3) }}
            </div>
            <div class="text-adm-sm text-secondary-900 mt-0.5">
              {{ formatDate(day.date) }}
            </div>
          </div>
        </div>

        <!-- Rejilla horaria -->
        <div class="grid grid-cols-[3.5rem_repeat(7,1fr)]">
          <div>
            <div
              v-for="hour in hours"
              :key="hour"
              class="font-mono text-adm-xs text-secondary-400 text-right pr-2"
              :style="{ height: `${PX_PER_HOUR}px` }"
            >
              {{ String(hour).padStart(2, "0") }}:00
            </div>
          </div>

          <div
            v-for="day in weekDays"
            :key="day.key"
            class="relative border-l border-line-soft"
            :style="{ height: `${hours.length * PX_PER_HOUR}px` }"
          >
            <div
              v-for="hour in hours"
              :key="hour"
              class="border-t border-line-soft"
              :style="{ height: `${PX_PER_HOUR}px` }"
            />

            <button
              v-for="session in byDay.get(day.date) ?? []"
              :key="session.id"
              v-show="blockStyle(session)"
              type="button"
              class="absolute left-1 right-1 rounded-adm-sm px-1.5 py-1 text-left overflow-hidden cursor-pointer border"
              :class="
                session.isDone
                  ? 'bg-surface-soft border-line text-secondary-500'
                  : 'bg-accent-soft border-accent-tint text-primary-600'
              "
              :style="blockStyle(session) ?? undefined"
              @click="$emit('open', session)"
            >
              <span class="block font-mono text-adm-xs truncate">
                {{ session.startTime }}
              </span>
              <span class="block text-adm-sm font-medium truncate">
                {{ session.courseName }}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </AulaCard>
</template>
