<script setup lang="ts">
import DeltaPill from "@/modules/admin/components/ui/delta-pill.vue";
import type { RevenueSummary } from "../models/report.model";
import ReportSection from "./report-section.vue";

defineProps<{
  ranked: RevenueSummary[];
  loading: boolean;
}>();
</script>

<template>
    <ReportSection
      title="Resumen por moneda"
      hint="Cada moneda por separado: los montos nunca se suman entre sí"
      :loading="loading"
    >
      <div class="overflow-x-auto">
        <table class="w-full min-w-200 border-collapse">
          <thead>
            <tr class="bg-admin-bg">
              <th class="text-left px-5.5 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Moneda</th>
              <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Facturado</th>
              <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Cobrado</th>
              <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Periodo anterior</th>
              <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Pendiente</th>
              <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Canceladas</th>
              <th class="text-right px-3 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Ticket prom.</th>
              <th class="text-right px-5.5 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold">Matrículas</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in ranked" :key="row.symbol ?? '—'" class="adm-row border-t border-line-soft">
              <td class="px-5.5 py-3">
                <span class="inline-flex items-center gap-2">
                  <span class="font-mono text-adm-sm font-bold text-primary-500 bg-accent-soft px-2 py-0.5 rounded-adm-sm">
                    {{ row.symbol }}
                  </span>
                  <span class="text-adm-sm font-semibold text-secondary-700">{{ row.name }}</span>
                </span>
              </td>
              <td class="px-3 py-3 text-right font-mono text-adm-sm text-secondary-500">{{ row.billed_formatted }}</td>
              <td class="px-3 py-3 text-right font-mono text-adm-sm font-bold text-secondary-900">
                {{ row.paid_formatted }}
                <DeltaPill class="mt-1" :percent="row.change_percent" />
              </td>
              <td class="px-3 py-3 text-right font-mono text-adm-sm text-secondary-400">{{ row.previous_formatted }}</td>
              <td class="px-3 py-3 text-right font-mono text-adm-sm" :class="row.pending > 0 ? 'text-danger-DEFAULT font-bold' : 'text-secondary-400'">
                {{ row.pending_formatted }}
                <div class="text-adm-label text-secondary-400 font-normal">{{ row.pending_percent }}% de lo facturado</div>
              </td>
              <td class="px-3 py-3 text-right font-mono text-adm-sm text-secondary-500">
                {{ row.cancelled_formatted }}
                <div class="text-adm-label text-secondary-400">{{ row.cancelled_count }} {{ row.cancelled_count === 1 ? "matrícula" : "matrículas" }}</div>
              </td>
              <td class="px-3 py-3 text-right font-mono text-adm-sm text-secondary-500">{{ row.average_formatted }}</td>
              <td class="px-5.5 py-3 text-right font-mono text-adm-sm text-secondary-500">{{ row.enrollments }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </ReportSection>
</template>
