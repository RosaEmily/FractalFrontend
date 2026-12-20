<script setup lang="ts">
import { mdiAccountTieOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import type { ScheduleSlotDTO } from "../../dto/coordinator.dto";
import { formatDate } from "../../utils/format";
import ScheduleChips from "./schedule-chips.vue";

/** Un curso con quién lo dicta, sus fechas y horarios. Sirve para grupos y docentes. */
defineProps<{
  course: string;
  teacher?: string | null;
  schedules: ScheduleSlotDTO[];
  startDate?: string | null;
  endDate?: string | null;
  /** Texto de apoyo bajo el nombre (grupo, alumnos…). */
  meta?: string;
}>();
</script>

<template>
  <div class="py-2.5 first:pt-0 last:pb-0">
    <div
      class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
    >
      <p class="font-display text-adm-base font-bold text-secondary-900">
        {{ course }}
      </p>
      <span v-if="startDate" class="font-mono text-adm-xs text-secondary-400">
        {{ formatDate(startDate, true)
        }}<template v-if="endDate"> → {{ formatDate(endDate, true) }}</template>
      </span>
    </div>
    <p v-if="meta" class="text-adm-sm text-secondary-500">{{ meta }}</p>
    <p
      v-if="teacher !== undefined"
      class="mt-0.5 flex items-center gap-1 text-adm-sm text-secondary-500"
    >
      <HeroCore
        :path="mdiAccountTieOutline"
        class="size-3.5 text-secondary-400"
      />
      {{ teacher ?? "Docente por asignar" }}
    </p>
    <ScheduleChips :schedules="schedules" class="mt-2" />
    <slot />
  </div>
</template>
