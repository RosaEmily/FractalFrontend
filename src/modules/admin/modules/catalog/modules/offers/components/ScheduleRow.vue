<script setup lang="ts">
/**
 * Fila de horario (`AdmHorarioRow` del diseño): día · inicio · hasta · fin,
 * con la duración en chips debajo. El INICIO es el ancla: cambiar la duración
 * mueve el fin, cambiar el fin recalcula la duración y cambiar el inicio
 * conserva la duración.
 */
import { computed, ref } from "vue";
import { viewerSchedule, weeklyToLima } from "@/shared/utils/viewer-time";
import {
  SelectCore,
  DatePicketCore,
  InputNumberCore,
  HeroCore,
} from "@/shared/components";
import { mdiClose, mdiContentCopy } from "@mdi/js";
import { DAY_OF_WEEK_OPTIONS } from "../constants/offer.constant";
import type { OfferSchedule } from "../models/offer.model";
import {
  DURATION_PRESETS,
  formatDuration,
  scheduleDuration,
  setScheduleDuration,
  setScheduleEnd,
  setScheduleStart,
} from "../utils/offer-form";

const props = defineProps<{ schedule: OfferSchedule; removable: boolean }>();
const emit = defineEmits<{ copy: []; remove: []; change: []; day: [value: string] }>();

/* "Otra" abre el campo en minutos; queda abierto si la duración no es rápida. */
const customOpen = ref(false);
const isCustom = () => {
  const duration = scheduleDuration(props.schedule);
  return customOpen.value || (!!duration && !DURATION_PRESETS.includes(duration));
};

const pick = (minutes: number) => {
  customOpen.value = false;
  setScheduleDuration(props.schedule, minutes);
  emit("change");
};

/* Lo que se ve está en la zona del navegador; `schedule` sigue en hora de Lima. */
const view = computed(() => viewerSchedule(props.schedule));
/* El selector de hora solo entiende `HH:mm:ss`. */
const clockValue = (time: string) => (time ? `${time}:00` : "");

const setDay = (day: unknown) => {
  emit("day", weeklyToLima(String(day ?? ""), view.value.startTime).day);
};

const setStart = (value: unknown) => {
  const lima = weeklyToLima(view.value.day, String(value ?? ""));
  if (lima.day !== props.schedule.dayOfWeek) emit("day", lima.day);
  setScheduleStart(props.schedule, lima.time);
  emit("change");
};

const setEnd = (value: unknown) => {
  setScheduleEnd(props.schedule, weeklyToLima(view.value.day, String(value ?? "")).time);
  emit("change");
};
</script>

<template>
  <div class="flex flex-col gap-2 rounded-adm-sm border border-line-soft bg-admin-bg p-2.5">
    <div class="flex flex-wrap items-center gap-2">
      <SelectCore
        class="w-36"
        :model-value="view.day"
        optionLabel="label"
        optionValue="value"
        placeholder="Día"
        :options="DAY_OF_WEEK_OPTIONS"
        @update:model-value="setDay"
      />
      <DatePicketCore
        class="w-28"
        :model-value="clockValue(view.startTime)"
        time-only
        hour-format="24"
        :step-minute="15"
        placeholder="Inicio"
        dayjs-format-input="HH:mm"
        dayjs-format-value="HH:mm:ss"
        @update:model-value="setStart"
      />
      <span class="text-adm-sm text-secondary-400">hasta</span>
      <DatePicketCore
        class="w-28"
        :model-value="clockValue(view.endTime)"
        time-only
        hour-format="24"
        :step-minute="5"
        placeholder="Fin"
        dayjs-format-input="HH:mm"
        dayjs-format-value="HH:mm:ss"
        @update:model-value="setEnd"
      />
      <div class="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          class="inline-flex cursor-pointer text-secondary-400 hover:text-secondary-900 disabled:cursor-not-allowed disabled:opacity-40"
          v-tooltip.top="'Copiar a otro día'"
          aria-label="Copiar a otro día"
          :disabled="!schedule.dayOfWeek"
          @click="$emit('copy')"
        >
          <HeroCore :path="mdiContentCopy" class="size-4" />
        </button>
        <button
          v-if="removable"
          type="button"
          class="inline-flex cursor-pointer text-secondary-400 hover:text-danger-DEFAULT"
          v-tooltip.top="'Quitar horario'"
          aria-label="Quitar horario"
          @click="$emit('remove')"
        >
          <HeroCore :path="mdiClose" class="size-4" />
        </button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1">
      <button
        v-for="minutes in DURATION_PRESETS"
        :key="minutes"
        type="button"
        class="dur-chip"
        :class="{ 'is-active': scheduleDuration(schedule) === minutes && !isCustom() }"
        @click="pick(minutes)"
      >
        {{ formatDuration(minutes) }}
      </button>
      <button
        type="button"
        class="dur-chip"
        :class="{ 'is-active': isCustom() }"
        @click="customOpen = !customOpen"
      >
        Otra
      </button>
      <InputNumberCore
        v-if="isCustom()"
        class="w-28"
        :model-value="scheduleDuration(schedule)"
        :min="5"
        :max="720"
        :step="5"
        suffix=" min"
        @update:model-value="
          setScheduleDuration(schedule, ($event as number | null) ?? null);
          $emit('change');
        "
      />
    </div>
  </div>
</template>

<style scoped src="./ScheduleRow.css"></style>
