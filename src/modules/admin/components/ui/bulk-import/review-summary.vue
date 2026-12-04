<script setup lang="ts">
import {
  DocumentTextIcon,
  ExclamationTriangleIcon,
} from "@heroicons/vue/24/outline";
import type { ImportSummary } from "@/modules/admin/modules/people/shared/import/types";

defineProps<{
  step: number;
  filename: string;
  summary: ImportSummary | null;
  phase: "review" | "sending" | "paused" | "done";
  statusText: string;
  processed: number;
  validCount: number;
  progress: number;
  created: number;
  failed: number;
  busy: boolean;
  downloading: boolean;
  number: (value: number) => string;
}>();
const emit = defineEmits<{
  reset: [];
  report: [invalidOnly: boolean];
}>();
</script>

<template>
  <div v-if="step === 2" class="import-file-row">
    <span class="import-file-icon"><DocumentTextIcon class="size-5" /></span>
    <div class="min-w-0 flex-1">
      <b class="block truncate">{{ filename }}</b
      ><span>{{ number(summary?.total ?? 0) }} registros revisados</span>
    </div>
    <button class="import-text-button" :disabled="busy" @click="emit('reset')">
      Cambiar archivo
    </button>
  </div>
  <div v-if="step === 3" class="import-progress-block" aria-live="polite">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h3>{{ statusText }}</h3>
      <span class="font-mono text-adm-sm"
        >{{ number(processed) }} / {{ number(validCount) }}</span
      >
    </div>
    <div
      class="import-progress"
      role="progressbar"
      :aria-valuenow="progress"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-label="Avance de la importación"
    >
      <span :style="{ width: `${progress}%` }" />
    </div>
    <p v-if="phase === 'sending'">
      Mantén esta pantalla abierta hasta terminar. Las contraseñas temporales
      solo se conservan mientras no la cierres.
    </p>
    <p v-else-if="phase === 'paused'">
      Las cuentas ya creadas están guardadas. Puedes continuar con las filas
      pendientes.
    </p>
    <p v-else>
      Descarga el reporte ahora: las contraseñas temporales no se guardan y se
      pierden al salir de esta pantalla.
    </p>
  </div>
  <div class="import-stats">
    <div>
      <span>{{
        step === 2 ? "REGISTROS EN EL ARCHIVO" : "REGISTROS POR IMPORTAR"
      }}</span
      ><b>{{ number(step === 2 ? (summary?.total ?? 0) : validCount) }}</b>
    </div>
    <div class="positive">
      <span>{{ step === 2 ? "LISTOS PARA IMPORTAR" : "CUENTAS CREADAS" }}</span
      ><b>{{ number(step === 2 ? validCount : created) }}</b>
    </div>
    <div :class="{ negative: step === 2 ? summary?.invalid : failed }">
      <span>{{
        step === 2 ? "REQUIEREN REVISIÓN" : "NO SE PUDIERON CREAR"
      }}</span
      ><b>{{ number(step === 2 ? (summary?.invalid ?? 0) : failed) }}</b>
    </div>
  </div>
  <div v-if="step === 2 && summary?.invalid" class="import-notice">
    <ExclamationTriangleIcon class="size-4 shrink-0" /><span
      >Importaremos solo los {{ number(validCount) }} registros válidos.
      Descarga las observaciones para corregir los demás.</span
    ><button
      class="import-text-button shrink-0"
      :disabled="downloading"
      @click="emit('report', true)"
    >
      Descargar observaciones
    </button>
  </div>
</template>

<style scoped src="./review-summary.css"></style>
