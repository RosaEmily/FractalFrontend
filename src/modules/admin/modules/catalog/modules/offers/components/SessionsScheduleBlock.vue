<script setup lang="ts">
import { mdiPlus, mdiAutoFix } from "@mdi/js";

import { HeroCore, ButtonCore } from "@/shared/components";
import SessionsRowEditor from "./SessionsRowEditor.vue";
import {
  dayLabel,
  type ScheduleBlockView,
  type SessionRow,
} from "../utils/sessions-schedule";

defineProps<{
  block: ScheduleBlockView;
  range: string;
  takenDatesFor: (scheduleId: number, exceptKey: string) => Date[];
}>();
const patchRow = (row: SessionRow, patch: Partial<SessionRow>) =>
  Object.assign(row, patch);

defineEmits<{ fill: []; add: []; remove: [row: SessionRow] }>();
</script>

<template>
  <div class="overflow-hidden rounded-adm-sm border border-control-border">
    <!-- Cabecera del HORARIO dentro del curso. -->
    <div
      class="flex flex-wrap items-center gap-2.5 border-b border-control-border bg-admin-bg px-3 py-2"
    >
      <span class="font-mono text-caption font-bold text-secondary-900">
        {{ block.label }} · hora de Lima
      </span>
      <span class="font-mono text-caption text-secondary-400">
        {{ block.rows.length }} sesión(es)
      </span>

      <ButtonCore
        class="!w-auto ml-auto"
        severity="secondary"
        text
        size="small"
        :label="block.missing ? `Generar ${block.missing}` : 'Completo'"
        :disabled="!block.missing"
        :title="
          block.missing
            ? 'Agregar las fechas que faltan de este horario.'
            : 'Este horario ya tiene todas sus fechas.'
        "
        @click="$emit('fill')"
      >
        <template #icon>
          <HeroCore :path="mdiAutoFix" size="14" />
        </template>
      </ButtonCore>

      <ButtonCore
        class="!w-auto"
        severity="secondary"
        text
        size="small"
        label="Agregar una"
        :disabled="!block.missing"
        :title="
          block.missing
            ? 'Agregar la próxima fecha libre de este horario.'
            : 'No quedan fechas libres en este horario.'
        "
        @click="$emit('add')"
      >
        <template #icon>
          <HeroCore :path="mdiPlus" size="14" />
        </template>
      </ButtonCore>
    </div>

    <!--
      Un estado vacío que no dice POR QUÉ está vacío deja al usuario
      buscando el problema en el sitio equivocado: acá la causa suele
      ser que el rango del curso y el día del horario no se cruzan.
    -->
    <p
      v-if="block.outOfRange"
      class="bg-amber-soft px-3.5 py-3 text-center text-adm-sm text-amber-DEFAULT"
    >
      Ningún {{ dayLabel(block.schedule.dayOfWeek).toLowerCase() }}
      cae entre el {{ range }}, así que este horario no tiene
      fecha posible. Corrige las fechas del curso o el día del
      horario en el programa.
    </p>

    <p
      v-else-if="!block.rows.length"
      class="px-3.5 py-3 text-center text-adm-sm text-secondary-400"
    >
      Aún no se generaron sesiones para este horario.
    </p>

    <div v-if="block.rows.length" class="flex flex-col gap-2 p-2.5">
      <SessionsRowEditor
        v-for="row in block.rows"
        :key="row.key"
        :row="row"
        @patch="patchRow(row, $event)"
        :block="block"
        :taken-dates="takenDatesFor(row.scheduleId, row.key)"
        @remove="$emit('remove', row)"
      />
    </div>
  </div>
</template>
