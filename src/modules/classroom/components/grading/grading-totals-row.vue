<script setup lang="ts">
import type { CourseEvaluationDTO } from "../../dto/teacher.dto";
import { formatScore } from "../../utils/format";

defineProps<{
  evaluations: CourseEvaluationDTO[];
  gridColumns: string;
  averages: Map<number, number | null>;
  weightTotal: number;
}>();
</script>

<template>
  <!-- Fila de cierre: fondo crema y borde grueso, como el diseño. -->
  <div
    class="grid items-center gap-3.5 border-t-[1.5px] border-line bg-surface-page px-[1.125rem] py-[0.813rem] font-semibold"
    :style="{ gridTemplateColumns: gridColumns }"
  >
    <span />
    <span class="text-secondary-900">Promedio del aula</span>
    <span
      v-for="evaluation in evaluations"
      :key="evaluation.id"
      class="text-center font-mono text-adm-sm"
    >
      {{ formatScore(averages.get(evaluation.id) ?? null) }}
    </span>
    <span class="text-center font-mono text-adm-sm">
      {{ weightTotal }}% total
    </span>
    <span />
  </div>
</template>
