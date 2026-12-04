<script setup lang="ts">
import { ref } from "vue";
import {
  ArrowDownTrayIcon,
  CheckIcon,
  ExclamationTriangleIcon,
} from "@heroicons/vue/24/outline";
import { ButtonCore } from "@/shared/components";
import { usePeopleImport } from "@/modules/admin/modules/people/shared/import/usePeopleImport";
import type {
  ImportColumn,
  ImportKind,
} from "@/modules/admin/modules/people/shared/import/types";
import ReviewSummary from "./bulk-import/review-summary.vue";
import ReviewTable from "./bulk-import/review-table.vue";
import UploadStep from "./bulk-import/upload-step.vue";

const props = defineProps<{
  title: string;
  entity: string;
  kind: ImportKind;
  redirect: string;
  columns: ImportColumn[];
}>();
const {
  mode,
  text,
  filename,
  summary,
  phase,
  processed,
  created,
  failed,
  rows,
  visibleTotal,
  page,
  filter,
  reading,
  sending,
  downloading,
  error,
  busy,
  step,
  validCount,
  progress,
  pages,
  statusText,
  number,
  statusLabel,
  read,
  start,
  changePage,
  template,
  report,
  reset,
} = usePeopleImport(props);
const input = ref<HTMLInputElement | null>(null);
function onFile(event: Event) {
  const element = event.target as HTMLInputElement;
  const file = element.files?.[0];
  if (file) read(file);
  element.value = "";
}
</script>

<template>
  <section class="import-panel" aria-labelledby="import-title">
    <header class="import-header">
      <div>
        <p class="import-eyebrow">PERSONAS / IMPORTACIÓN MASIVA</p>
        <h2 id="import-title">{{ title }}</h2>
        <p class="import-description">
          Carga tu archivo, revisa los datos y crea las cuentas en un solo
          proceso.
        </p>
      </div>
      <ButtonCore
        class="!w-auto shrink-0"
        size="small"
        severity="secondary"
        outlined
        label="Descargar plantilla"
        @click="template"
        ><template #icon><ArrowDownTrayIcon class="size-4" /></template
      ></ButtonCore>
    </header>
    <ol class="import-steps" aria-label="Pasos de importación">
      <li
        v-for="(label, i) in [
          'Cargar archivo',
          'Revisar datos',
          'Importar y resultados',
        ]"
        :key="label"
        :class="{ current: step === i + 1, done: step > i + 1 }"
        :aria-current="step === i + 1 ? 'step' : undefined"
      >
        <span class="step-number"
          ><CheckIcon v-if="step > i + 1" class="size-3.5" /><template v-else>{{
            i + 1
          }}</template></span
        ><span>{{ label }}</span>
      </li>
    </ol>
    <div class="import-body">
      <div v-if="error" class="import-notice error" role="alert">
        <ExclamationTriangleIcon class="size-5 shrink-0" /><span>{{
          error
        }}</span>
      </div>
      <UploadStep
        v-if="step === 1"
        v-model:mode="mode"
        v-model:text="text"
        :columns="columns"
        :busy="busy"
        :reading="reading"
        :number="number"
        @pick="input?.click()"
        @drop="read"
        @read="read()"
      />
      <template v-else>
        <ReviewSummary
          :step="step"
          :filename="filename"
          :summary="summary"
          :phase="phase"
          :status-text="statusText"
          :processed="processed"
          :valid-count="validCount"
          :progress="progress"
          :created="created"
          :failed="failed"
          :busy="busy"
          :downloading="downloading"
          :number="number"
          @reset="reset"
          @report="report"
        />
        <ReviewTable
          :step="step"
          :rows="rows"
          :filter="filter"
          :page="page"
          :pages="pages"
          :visible-total="visibleTotal"
          :busy="busy"
          :number="number"
          :status-label="statusLabel"
          @change-page="changePage"
        />
        <p v-if="step === 2" class="import-fine-print">
          La revisión comprueba el archivo. Los correos y documentos ya
          registrados se verifican al crear cada cuenta.
        </p>
      </template>
    </div>
    <footer class="import-footer">
      <ButtonCore
        as="RouterLink"
        :to="{ name: redirect }"
        class="!w-auto"
        severity="secondary"
        outlined
        :label="step === 3 ? 'Volver al listado' : 'Cancelar'"
        :disabled="sending"
      /><span v-if="step === 2" class="import-footer-note"
        >{{ number(validCount) }} {{ entity }} listos para crear</span
      >
      <div class="flex flex-wrap items-center gap-2.5">
        <ButtonCore
          v-if="step === 2"
          class="!w-auto"
          :label="`Importar ${number(validCount)} ${entity}`"
          :disabled="!validCount || busy"
          :loading="sending"
          @click="start"
        /><ButtonCore
          v-if="step === 3"
          class="!w-auto"
          severity="secondary"
          outlined
          label="Descargar reporte"
          :loading="downloading"
          @click="report()"
        /><ButtonCore
          v-if="phase === 'paused'"
          class="!w-auto"
          label="Continuar importación"
          :loading="sending"
          @click="start"
        /><ButtonCore
          v-if="phase === 'done'"
          class="!w-auto"
          label="Nueva importación"
          @click="reset"
        />
      </div>
    </footer>
    <input
      ref="input"
      type="file"
      accept=".xlsx,.csv,.tsv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
      class="sr-only"
      aria-label="Archivo de importación"
      :disabled="busy"
      @change="onFile"
    />
  </section>
</template>

<style scoped src="./bulk-import.css"></style>
