<script setup lang="ts">
import type { RevenueReport } from "../models/report.model";
import ReportBar from "./report-bar.vue";
import ReportSection from "./report-section.vue";

defineProps<{
  data: RevenueReport | null;
  loading: boolean;
}>();

const STATUS_TONE: Record<string, string> = {
  paid: "bg-success-soft text-success-DEFAULT",
  pending: "bg-amber-soft text-amber-DEFAULT",
  cancelled: "bg-admin-bg text-secondary-500",
  failed: "bg-danger-soft text-danger-DEFAULT",
};
</script>

<template>
  <div class="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
    <ReportSection
      title="Medios de pago"
      hint="Qué parte de lo cobrado entra por cada medio, dentro de su moneda"
      :loading="loading"
    >
      <div v-if="!data?.by_method.length" class="px-5.5 py-8 text-center text-adm-base text-secondary-500">
        No hubo cobros en el periodo.
      </div>
      <ul v-else class="list-none m-0 px-5.5 py-2">
        <li
          v-for="(row, index) in data.by_method"
          :key="`${row.method}-${row.currency}`"
          class="py-3"
          :class="index < data.by_method.length - 1 ? 'border-b border-line-soft' : ''"
        >
          <div class="flex items-baseline justify-between gap-3 mb-1.5">
            <span class="text-adm-base font-semibold text-secondary-900 truncate">
              {{ row.method }}
              <span class="font-mono text-adm-xs text-secondary-400 ml-1">{{ row.symbol }}</span>
            </span>
            <span class="font-mono text-adm-sm font-bold text-secondary-900 shrink-0">{{ row.formatted }}</span>
          </div>
          <ReportBar :percent="row.share_percent" :threshold="0" />
          <div class="text-adm-label text-secondary-400 mt-1">
            {{ row.payments }} {{ row.payments === 1 ? "pago" : "pagos" }}
          </div>
        </li>
      </ul>
    </ReportSection>

    <ReportSection
      title="Estado de las matrículas"
      hint="Matrículas del periodo según su estado de pago"
      :loading="loading"
    >
      <div v-if="!data?.by_status.length" class="px-5.5 py-8 text-center text-adm-base text-secondary-500">
        No hubo matrículas en el periodo.
      </div>
      <ul v-else class="list-none m-0 px-5.5 py-2">
        <li
          v-for="(row, index) in data.by_status"
          :key="`${row.status}-${row.currency}`"
          class="py-3 flex items-center justify-between gap-3"
          :class="index < data.by_status.length - 1 ? 'border-b border-line-soft' : ''"
        >
          <span class="flex items-center gap-2 min-w-0">
            <span
              class="font-mono text-adm-xs font-bold px-1.5 py-0.5 rounded-adm-sm tracking-wider shrink-0"
              :class="STATUS_TONE[row.status] ?? 'bg-admin-bg text-secondary-500'"
            >
              {{ row.label }}
            </span>
            <span class="font-mono text-adm-xs text-secondary-400">{{ row.symbol }}</span>
          </span>
          <span class="text-right shrink-0">
            <span class="font-mono text-adm-sm font-bold text-secondary-900 block">{{ row.formatted }}</span>
            <span class="text-adm-label text-secondary-400">
              {{ row.enrollments }} {{ row.enrollments === 1 ? "matrícula" : "matrículas" }}
            </span>
          </span>
        </li>
      </ul>
    </ReportSection>
  </div>
</template>
