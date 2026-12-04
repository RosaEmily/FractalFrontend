<script setup lang="ts">
import {
  mdiCheckCircleOutline,
  mdiTrophyOutline,
  mdiChartBoxOutline,
  mdiClipboardTextOutline,
} from "@mdi/js";
import type { FinalsDTO } from "../../dto/teacher.dto";
import { AulaStat } from "../ui";
import { formatScore } from "../../utils/format";

defineProps<{
  data: FinalsDTO;
  missingFinals: number;
  classAverage: string;
  weightTotal: number;
}>();
</script>

<template>
  <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4 mb-5">
    <AulaStat
      label="Notas finales"
      :value="`${data.totals.with_grade}/${data.totals.students}`"
      :delta="missingFinals ? `${missingFinals} por calcular` : 'acta completa'"
      :icon="mdiTrophyOutline"
      :tone="missingFinals ? 'warning' : 'success'"
    />
    <AulaStat
      label="Aprobados"
      :value="data.totals.approved || '—'"
      :delta="`nota ≥ ${formatScore(data.totals.passing_score)}`"
      :icon="mdiCheckCircleOutline"
      tone="success"
    />
    <!--
      El promedio del aula y la suma de pesos son lo que sustenta el
      cierre: sin ellos el docente no sabe si el acta que va a cerrar
      tiene sentido.
    -->
    <AulaStat
      label="Promedio del aula"
      :value="classAverage"
      :icon="mdiChartBoxOutline"
      tone="info"
    />
    <AulaStat
      label="Suma de pesos"
      :value="`${weightTotal}%`"
      :delta="data.requirements.weights_ok ? 'válida' : 'no suma 100%'"
      :icon="mdiClipboardTextOutline"
      :tone="data.requirements.weights_ok ? 'success' : 'danger'"
    />
  </div>
</template>
