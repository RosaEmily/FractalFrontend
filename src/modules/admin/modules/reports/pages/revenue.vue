<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import { SelectCore } from "@/shared/components";
import reportService from "../services/report.service";
import { useReport } from "../composables/useReport";
import type { RevenueReport, RevenueRow } from "../models/report.model";
import ReportLayout from "../components/report-layout.vue";
import ReportTotals from "../components/report-totals.vue";
import ReportFiltersBar from "../components/report-filters.vue";
import ReportSection from "../components/report-section.vue";
import ReportBar from "../components/report-bar.vue";
import ReportTrend from "../components/report-trend.vue";
import RevenueCurrencySummary from "../components/revenue-currency-summary.vue";
import RevenueBreakdown from "../components/revenue-breakdown.vue";
import { exportCsv } from "../utils/export-csv";
import currencyService from "@/modules/admin/modules/catalog/modules/currencies/services/currency.service";

const { data, loading, initializing, refreshing, apply } = useReport<RevenueReport>((filters) =>
  reportService.revenue(filters),
);

const currencyId = ref<number | null>(null);
const loadCurrencies = () => currencyService.all();

const items = computed<RevenueRow[]>(() => data.value?.items ?? []);
const totals = computed(() => data.value?.totals);
const summary = computed(() => data.value?.summary ?? []);

/*
 * Los montos de monedas distintas no se suman nunca. La API devuelve un
 * resumen por moneda, con símbolo, decimales y texto ya resueltos desde
 * `currencies`; aquí solo se elige cuál va grande (la de más matrículas) y se
 * listan las demás debajo.
 */
const ranked = computed(() =>
  // Se ordena por actividad (matrículas), no por monto: comparar 8,000 pesos
  // con 845 dólares no dice cuál moneda pesa más.
  [...summary.value].sort((a, b) => b.enrollments - a.enrollments),
);
const main = computed(() => ranked.value[0]);
const others = computed(() => ranked.value.slice(1));

const COMPARE = "vs. periodo anterior";

const totalCards = computed(() => {
  const t = totals.value;
  if (!t || !main.value) return [];

  const many = others.value.length > 0;

  return [
    {
      label: "Cobrado en el periodo",
      value: main.value.paid_formatted,
      valueLabel: many ? main.value.name : null,
      change: { percent: main.value.change_percent, suffix: COMPARE },
      extra: others.value.map((row) => ({
        label: row.name,
        text: row.paid_formatted,
        percent: row.change_percent,
      })),
      tone: "success" as const,
    },
    {
      label: "Pendiente de cobro",
      value: main.value.pending_formatted,
      valueLabel: many ? main.value.name : null,
      hint: `${main.value.pending_percent}% de lo facturado`,
      extra: others.value.map((row) => ({
        label: row.name,
        text: row.pending_formatted,
      })),
      tone: main.value.pending > 0 ? ("danger" as const) : ("default" as const),
    },
    {
      label: "Matrículas vigentes",
      value: t.enrollments,
      hint: "sin contar las canceladas",
    },
    {
      label: "Programas con venta",
      value: t.offers,
      hint: t.currencies > 1 ? `en ${t.currencies} monedas` : "cohortes con movimiento",
    },
  ];
});

const onExport = () =>
  exportCsv<RevenueRow>("ingresos-y-cobranza", [
    { header: "Programa", value: (r) => r.offer_name },
    { header: "Prefijo", value: (r) => r.offer_prefix },
    { header: "Moneda", value: (r) => r.symbol },
    { header: "Matrículas", value: (r) => r.enrollments },
    { header: "Cobrado", value: (r) => r.paid },
    { header: "Pendiente", value: (r) => r.pending },
    { header: "Ticket promedio", value: (r) => r.average },
    { header: "% cobrado", value: (r) => r.paid_percent },
  ], items.value);
</script>

<template>
  <ReportLayout
    title="Ingresos y cobranza"
    :count="items.length"
    :loading="initializing"
    :refreshing="refreshing"
    :empty="!items.length"
  >
    <template #totals>
      <ReportTotals :items="totalCards" :loading="initializing" />
    </template>

    <template #extra>
      <div v-if="initializing || summary.length" class="flex flex-col gap-3.5 mb-3.5">
        <RevenueCurrencySummary :ranked="ranked" :loading="initializing" />

        <ReportSection
          title="Cobrado por mes"
          hint="Una escala por moneda; los meses sin cobro quedan en cero"
          :loading="initializing"
        >
          <ReportTrend :points="data?.series ?? []" />
        </ReportSection>

        <RevenueBreakdown :data="data" :loading="initializing" />
      </div>
    </template>

    <template #filters>
      <ReportFiltersBar
        :loading="loading"
        :can-export="items.length > 0"
        @apply="(range) => apply({ ...range, currency_id: currencyId ?? undefined })"
        @export="onExport"
      >
        <template #extra>
          <div class="min-w-42.5">
            <span
              class="font-mono text-adm-label text-secondary-400 tracking-wider block mb-1.5"
            >
              MONEDA
            </span>
            <SelectCore
              v-model="currencyId"
              :service="loadCurrencies"
              auto-load
              option-label="name"
              option-value="id"
              placeholder="Todas"
              show-clear
            />
          </div>
        </template>
      </ReportFiltersBar>
    </template>

    <table class="w-full min-w-225 border-collapse">
      <thead>
        <tr class="bg-admin-bg">
          <th class="text-left px-5.5 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Programa</th>
          <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Matrículas</th>
          <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Cobrado</th>
          <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Pendiente</th>
          <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Ticket prom.</th>
          <th class="text-left px-5.5 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold w-45">% cobrado</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in items"
          :key="`${row.offer_id}-${row.currency}`"
          class="adm-row border-t border-line-soft"
        >
          <td class="px-5.5 py-3">
            <RouterLink
              :to="{ name: 'offers.update', params: { id: row.offer_id } }"
              class="block text-adm-base font-semibold text-secondary-900 hover:text-primary-500 hover:underline"
            >
              {{ row.offer_name }}
            </RouterLink>
            <div class="font-mono text-adm-sm text-secondary-400">
              <template v-if="row.offer_prefix">{{ row.offer_prefix }} · </template>{{ row.symbol }}
            </div>
          </td>
          <td class="px-3 py-3 text-right font-mono text-adm-sm text-secondary-500">
            {{ row.enrollments }}
          </td>
          <td class="px-3 py-3 text-right font-mono text-adm-sm font-bold text-secondary-900">
            {{ row.paid_formatted }}
          </td>
          <td
            class="px-3 py-3 text-right font-mono text-adm-sm"
            :class="row.pending > 0 ? 'text-danger-DEFAULT font-bold' : 'text-secondary-400'"
          >
            {{ row.pending_formatted }}
          </td>
          <td class="px-3 py-3 text-right font-mono text-adm-sm text-secondary-500">
            {{ row.average_formatted }}
          </td>
          <td class="px-5.5 py-3">
            <ReportBar :percent="row.paid_percent" :threshold="95" />
          </td>
        </tr>
      </tbody>
    </table>
  </ReportLayout>
</template>
