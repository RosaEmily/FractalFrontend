<script setup lang="ts">
import { mdiClockOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import type { ScheduleSlotDTO } from "../../dto/coordinator.dto";
import { viewerWeekly } from "@/shared/utils/viewer-time";
import { WEEKDAY_LABEL } from "../../constants/labels";

/** Horario semanal en pastillas: "Lun 18:00–20:00". Sin horario avisa, no deja el hueco. */
defineProps<{ schedules: ScheduleSlotDTO[] }>();

/** La API manda el día ya rotulado; solo cambia si la zona de quien mira lo mueve. */
const local = (slot: ScheduleSlotDTO) => {
  if (!slot.starts_at) return slot;
  const view = viewerWeekly(slot.starts_at, slot.ends_at, {
    day: "",
    startTime: slot.start,
    endTime: slot.end,
  });

  return {
    day: WEEKDAY_LABEL[view.day] ?? slot.day,
    start: view.startTime,
    end: view.endTime,
  };
};
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5">
    <template v-if="schedules.length">
      <span
        v-for="slot in schedules.map(local)"
        :key="`${slot.day}-${slot.start}`"
        class="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface-paper px-2.5 py-1 text-adm-sm text-secondary-600"
      >
        <HeroCore
          :path="mdiClockOutline"
          class="size-3.5 text-primary-DEFAULT"
        />
        <b class="font-semibold text-secondary-900">{{ slot.day }}</b>
        {{ slot.start }}–{{ slot.end }}
      </span>
    </template>
    <span v-else class="text-adm-sm text-secondary-400"
      >Horario por definir</span
    >
  </div>
</template>
