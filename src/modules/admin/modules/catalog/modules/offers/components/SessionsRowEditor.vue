<script setup lang="ts">
import { mdiClose } from "@mdi/js";

import {
  HeroCore,
  InputTextCore,
  DatePicketCore,
} from "@/shared/components";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import type { ScheduleBlockView, SessionRow } from "../utils/sessions-schedule";

defineProps<{
  row: SessionRow;
  block: ScheduleBlockView;
  takenDates: Date[];
}>();
defineEmits<{ remove: [] }>();
</script>

<template>
  <div
    class="grid grid-cols-1 items-start gap-2 sm:grid-cols-[7rem_8.5rem_1fr_1.2fr_7rem_2rem]"
  >
    <InputTextCore v-model="row.name" placeholder="Sesión 1" />
    <!--
      El calendario solo ofrece fechas VÁLIDAS para este horario:
      dentro del rango del curso, en su día de la semana y sin
      pisar otra sesión.
    -->
    <DatePicketCore
      v-model="row.sessionDate"
      dayjs-format-value="YYYY-MM-DD"
      :min-date="block.limits.min"
      :max-date="block.limits.max"
      :disabled-days="block.disabledDays"
      :disabled-dates="takenDates"
    />
    <InputTextCore v-model="row.topic" placeholder="Tema" />
    <InputTextCore v-model="row.meetLink" placeholder="Enlace (Meet/Zoom)" />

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
      title="Quitar esta sesión"
      @click="$emit('remove')"
    >
      <HeroCore :path="mdiClose" size="16" />
    </button>
    <span v-else />
  </div>
</template>
