<script setup lang="ts">
import {
  mdiAccountGroupOutline,
  mdiCertificateOutline,
  mdiChartBoxOutline,
  mdiClipboardTextOutline,
} from "@mdi/js";
import { AulaStat } from "../ui";
import { formatScore } from "../../utils/format";
import { useInjectedEvaluationsBoard } from "../../composables/useEvaluationsBoard";

const {
  draftWeight,
  draftOk,
  rows,
  gradedCount,
  currentCourse,
  customScore,
  maxScore,
  useCustomScore,
} = useInjectedEvaluationsBoard();
</script>

<template>
    <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4 mb-5">
      <AulaStat
        :icon="mdiChartBoxOutline"
        label="Suma de pesos"
        :value="`${draftWeight}%`"
        :delta="
          draftOk
            ? 'correcta'
            : draftWeight < 100
              ? `faltan ${Math.round((100 - draftWeight) * 100) / 100}%`
              : `sobran ${Math.round((draftWeight - 100) * 100) / 100}%`
        "
        :tone="draftOk ? 'success' : 'danger'"
      />
      <AulaStat
        :icon="mdiClipboardTextOutline"
        label="Evaluaciones"
        :value="rows.length || '—'"
        :delta="`${gradedCount} ya calificadas`"
      />
      <AulaStat
        :icon="mdiAccountGroupOutline"
        label="Alumnos"
        tone="info"
        :value="currentCourse?.students_count ?? '—'"
      />
      <AulaStat
        :icon="mdiCertificateOutline"
        label="Mínima aprobatoria"
        :value="`${formatScore(customScore)} / ${formatScore(maxScore)}`"
        :delta="useCustomScore ? 'la fija este grupo' : 'heredada del curso'"
        tone="warning"
      />
    </div>
</template>
