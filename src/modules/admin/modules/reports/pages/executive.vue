<script setup lang="ts">
import { useExecutiveReport } from "../composables/useExecutiveReport";
import ReportLayout from "../components/report-layout.vue";
import ReportTotals from "../components/report-totals.vue";
import ReportFiltersBar from "../components/report-filters.vue";
import ExecutiveTopPrograms from "../components/executive-top-programs.vue";
import ExecutiveCurrencyTables from "../components/executive-currency-tables.vue";

const {
  report, rows, loading, initializing, refreshing, apply,
  cutoffText, generatedText, totalCards, currencyGroups, exporting, exportReport,
} = useExecutiveReport();
</script>

<template>
  <ReportLayout
    :title="report ? `Resumen al ${cutoffText}` : 'Resumen ejecutivo'"
    :loading="initializing"
    :refreshing="refreshing"
    :empty="!rows.length"
  >
    <template #filters>
      <ReportFiltersBar
        cutoff
        :loading="loading"
        :can-export="rows.length > 0"
        @apply="(range) => apply({ cutoff: range.to })"
        :exporting="exporting"
        @export="exportReport"
      />
    </template>

    <template #totals>
      <ReportTotals :items="totalCards" :loading="initializing" />
    </template>

    <template #extra>
      <div v-if="report?.top_programs.length" class="mb-3.5">
        <ExecutiveTopPrograms :groups="report.top_programs" :loading="initializing" />
      </div>
    </template>

    <!--
      Una tabla por cada dos monedas (una en pantallas angostas): "Tipo" a la
      izquierda y un bloque de columnas por moneda, a todo el ancho. Con más
      monedas se apilan tablas en vez de crecer hacia los lados.
    -->
    <div v-if="report" class="px-5.5 pb-3 text-adm-sm text-secondary-400">
      Generado: {{ generatedText }}
    </div>
    <ExecutiveCurrencyTables v-if="report" :report="report" :rows="rows" :groups="currencyGroups" />

    <ul v-if="report?.notes.length" class="list-none m-0 px-5.5 py-4 border-t border-line-soft flex flex-col gap-1">
      <li v-for="note in report.notes" :key="note" class="text-adm-sm text-secondary-400">
        {{ note }}
      </li>
    </ul>
  </ReportLayout>
</template>
