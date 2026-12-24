<script setup lang="ts">
import { computed } from "vue";
import dayjs from "dayjs";
import { mdiClose } from "@mdi/js";
import { limaToViewer } from "@/shared/utils/viewer-time";

import {
  HeroCore,
  InputTextCore,
  DatePicketCore,
} from "@/shared/components";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import type { ScheduleBlockView, SessionRow } from "../utils/sessions-schedule";

const props = defineProps<{
  row: SessionRow;
  block: ScheduleBlockView;
  takenDates: Date[];
}>();
const emit = defineEmits<{
  remove: [];
  patch: [patch: Partial<SessionRow>];
}>();

/* El calendario elige el día de Lima; se avisa cuando para quien mira es otro. */
const otherDay = computed(() => {
  const start = props.block.schedule.startTime;
  if (!props.row.sessionDate || !start) return "";
  const view = limaToViewer(props.row.sessionDate, start).date;

  return view === props.row.sessionDate
    ? ""
    : `Para ti: ${dayjs(view, "YYYY-MM-DD").format("DD/MM/YYYY")}`;
});
</script>

<template>
  <div
    class="grid grid-cols-1 items-start gap-2 sm:grid-cols-[7rem_8.5rem_1fr_1.2fr_7rem_2rem]"
  >
    <InputTextCore
      :model-value="row.name"
      placeholder="Sesión 1"
      @update:model-value="emit('patch', { name: String($event ?? '') })"
    />
    <!--
      El calendario solo ofrece fechas VÁLIDAS para este horario:
      dentro del rango del curso, en su día de la semana y sin
      pisar otra sesión.
    -->
    <DatePicketCore
      
      :model-value="row.sessionDate"
      @update:model-value="emit('patch', { sessionDate: String($event ?? '') })"
      dayjs-format-value="YYYY-MM-DD"
      :min-date="block.limits.min"
      :max-date="block.limits.max"
      :disabled-days="block.disabledDays"
      :disabled-dates="takenDates"
      :hint-label="otherDay"
    />
    <InputTextCore
      :model-value="row.topic"
      placeholder="Tema"
      @update:model-value="emit('patch', { topic: String($event ?? '') })"
    />
    <InputTextCore
      :model-value="row.meetLink"
      placeholder="Enlace (Meet/Zoom)"
      @update:model-value="emit('patch', { meetLink: String($event ?? '') })"
    />

    <!--
      Qué le va a pasar a la fila al guardar. Una tabla donde
      crear y actualizar se ven igual no deja anticipar el
      resultado.
    -->
    <StatusPill
      v-if="row.existing"
      :label="row.status === 1 ? 'Dictada' : 'Se actualiza'"
      :tone="row.status === 1 ? 'success' : 'accent'"
      :dot="false"
    />
    <StatusPill v-else label="Nueva" tone="warning" :dot="false" />

    <!--
      Solo las nuevas se quitan: el endpoint nunca borra, así que
      quitar una existente prometería un borrado que no ocurre.
    -->
    <button
      v-if="!row.existing"
      type="button"
      class="adm-icon-btn inline-flex size-7 items-center justify-center rounded-adm-sm text-secondary-500"
      v-tooltip.top="'Quitar esta sesión'"
      @click="$emit('remove')"
     aria-label="Quitar esta sesión">
      <HeroCore :path="mdiClose" size="16" />
    </button>
    <span v-else />
  </div>
</template>
