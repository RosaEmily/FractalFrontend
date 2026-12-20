<script setup lang="ts">
import { mdiClockOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import type { ScheduleSlotDTO } from "../../dto/coordinator.dto";

/** Horario semanal en pastillas: "Lun 18:00–20:00". Sin horario avisa, no deja el hueco. */
defineProps<{ schedules: ScheduleSlotDTO[] }>();
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5">
    <template v-if="schedules.length">
      <span
        v-for="slot in schedules"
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
