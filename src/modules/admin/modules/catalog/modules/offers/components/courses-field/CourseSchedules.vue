<script setup lang="ts">
import {
  SelectCore,
  InputNumberCore,
  DatePicketCore,
  ButtonCore,
} from "@/shared/components";
import { DAY_OF_WEEK_OPTIONS } from "../../constants/offer.constant";
import type { OfferCourseItem, OfferSchedule } from "../../models/offer.model";
import {
  DURATION_PRESETS,
  formatDuration,
  scheduleDuration,
} from "../../utils/offer-form";

defineProps<{
  item: OfferCourseItem;
  isCustom: (schedule: OfferSchedule) => boolean;
}>();

const emit = defineEmits<{
  day: [schedule: OfferSchedule, day: unknown];
  copy: [schedule: OfferSchedule];
  remove: [index: number];
  preset: [schedule: OfferSchedule, minutes: number];
  custom: [schedule: OfferSchedule];
  start: [schedule: OfferSchedule, value: string];
  end: [schedule: OfferSchedule, value: string];
  duration: [schedule: OfferSchedule, minutes: number | null];
  add: [];
}>();
</script>

<template>
  <!-- Horarios: inicio, duración y fin enlazados (el inicio es el ancla). -->
  <div class="space-y-3 px-4 py-3">
    <p
      class="font-mono text-adm-label uppercase tracking-[0.06em] text-secondary-400"
    >
      Horario · un curso puede tener varios días con distinta hora
    </p>

    <div
      v-for="(schedule, scheduleIndex) in item.schedules"
      :key="scheduleIndex"
      class="space-y-2"
    >
      <div
        class="grid grid-cols-1 items-end gap-2 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
      >
        <SelectCore
          :model-value="schedule.dayOfWeek"
          label="Día"
          optionLabel="label"
          optionValue="value"
          placeholder="Seleccione el día"
          :options="DAY_OF_WEEK_OPTIONS"
          @update:model-value="emit('day', schedule, $event)"
        />
        <DatePicketCore
          :model-value="schedule.startTime"
          label="Inicio"
          time-only
          hour-format="24"
          :step-minute="15"
          dayjs-format-input="HH:mm"
          dayjs-format-value="HH:mm:ss"
          @update:model-value="emit('start', schedule, String($event ?? ''))"
        />
        <DatePicketCore
          :model-value="schedule.endTime"
          label="Fin"
          time-only
          hour-format="24"
          :step-minute="5"
          dayjs-format-input="HH:mm"
          dayjs-format-value="HH:mm:ss"
          @update:model-value="emit('end', schedule, String($event ?? ''))"
        />
        <div class="flex gap-1">
          <ButtonCore
            class="!w-auto"
            severity="secondary"
            outlined
            size="small"
            label="Copiar a otro día"
            :disabled="!schedule.dayOfWeek"
            @click="emit('copy', schedule)"
          />
          <ButtonCore
            class="!w-auto"
            severity="secondary"
            text
            size="small"
            label="Quitar"
            :disabled="item.schedules.length === 1"
            @click="emit('remove', scheduleIndex)"
          />
        </div>
      </div>

      <!-- Duración: cambiarla mueve el fin; cambiar el fin la recalcula. -->
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="mr-1 text-adm-sm text-secondary-500">Duración</span>
        <ButtonCore
          v-for="minutes in DURATION_PRESETS"
          :key="minutes"
          class="!w-auto"
          size="small"
          rounded
          :outlined="scheduleDuration(schedule) !== minutes || isCustom(schedule)"
          :severity="scheduleDuration(schedule) === minutes && !isCustom(schedule) ? undefined : 'secondary'"
          :label="formatDuration(minutes)"
          @click="emit('preset', schedule, minutes)"
        />
        <ButtonCore
          class="!w-auto"
          size="small"
          rounded
          :outlined="!isCustom(schedule)"
          :severity="isCustom(schedule) ? undefined : 'secondary'"
          label="Otra"
          @click="emit('custom', schedule)"
        />
        <InputNumberCore
          v-if="isCustom(schedule)"
          class="w-28"
          :model-value="scheduleDuration(schedule)"
          :min="5"
          :max="720"
          suffix=" min"
          @update:model-value="emit('duration', schedule, ($event as number | null) ?? null)"
        />
        <span
          v-if="scheduleDuration(schedule)"
          class="ml-1 font-mono text-adm-xs text-secondary-400"
        >
          {{ formatDuration(scheduleDuration(schedule)) }}
        </span>
      </div>
    </div>

    <ButtonCore
      class="!w-auto"
      severity="secondary"
      outlined
      size="small"
      label="Agregar horario"
      @click="emit('add')"
    />
  </div>
</template>
