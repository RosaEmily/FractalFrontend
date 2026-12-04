<script setup lang="ts">
import { mdiInformationOutline } from "@mdi/js";
import { HeroCore, TooltipCore } from "@/shared/components";
import type { ExecutiveReportDTO, MoneyCurrencyDTO } from "../dto/management.dto";

const props = defineProps<{
  report: ExecutiveReportDTO;
  rows: ExecutiveReportDTO["total"][];
  groups: MoneyCurrencyDTO[][];
}>();

type Row = ExecutiveReportDTO["total"];
const cell = (row: Row, currency: string | null) => row.cells[currency ?? ""]!;

/** % cobrado sobre lo facturado de una moneda; null si no hay facturación. */
const collectionRate = (currency: string | null) => {
  const total = props.report.total.cells[currency ?? ""];
  if (!total || total.billed <= 0) return null;
  return Math.min(100, Math.round((total.collected / total.billed) * 100));
};

const COLUMNS = [
  { key: "enrollments", label: "Matrículas" },
  { key: "billed_formatted", label: "Facturado" },
  { key: "collected_formatted", label: "Cobrado" },
  { key: "pending_formatted", label: "Pendiente" },
  { key: "cancelled_formatted", label: "Canceladas" },
] as const;
</script>

<template>
  <div class="flex flex-col">
    <div
      v-for="(group, gi) in groups"
      :key="gi"
      class="overflow-x-auto border-t border-line"
    >
      <table class="w-full border-collapse table-fixed" :style="{ minWidth: `${12 + group.length * 31}rem` }">
        <colgroup>
          <col style="width: 11rem" />
          <template v-for="c in group" :key="c.currency ?? '—'">
            <col v-for="col in COLUMNS" :key="col.key" />
          </template>
        </colgroup>
        <thead>
          <tr>
            <th rowspan="2" class="text-left align-bottom px-5.5 py-2.5 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold bg-admin-bg">
              Tipo
            </th>
            <th
              v-for="(c, index) in group"
              :key="c.currency ?? '—'"
              colspan="5"
              class="px-3 py-2.5 border-l border-line"
              :class="index % 2 === 0 ? 'bg-info-soft' : 'bg-success-soft'"
            >
              <div class="flex items-center justify-between gap-3">
                <span class="inline-flex items-center gap-2 font-display text-adm-base font-bold text-secondary-900">
                  <span class="font-mono text-adm-sm font-bold text-primary-500 bg-surface-paper px-2 py-0.5 rounded-adm-sm">{{ c.symbol }}</span>
                  {{ c.name }}
                </span>
                <span v-if="collectionRate(c.currency) !== null" class="inline-flex items-center gap-2 font-normal">
                  <span class="text-adm-xs text-secondary-500">Cobrado</span>
                  <span class="relative h-1.5 w-20 rounded-full bg-surface-paper overflow-hidden">
                    <span
                      class="absolute inset-y-0 left-0 rounded-full bg-success-DEFAULT"
                      :style="{ width: `${collectionRate(c.currency)}%` }"
                    />
                  </span>
                  <span class="font-mono text-adm-sm font-bold text-secondary-900">{{ collectionRate(c.currency) }}%</span>
                </span>
              </div>
            </th>
          </tr>
          <tr>
            <template v-for="(c, index) in group" :key="c.currency ?? '—'">
              <th
                v-for="(col, ci) in COLUMNS"
                :key="col.key"
                class="text-right px-3 py-2 font-mono text-adm-label text-secondary-500 tracking-wider uppercase font-semibold"
                :class="[index % 2 === 0 ? 'bg-info-soft/60' : 'bg-success-soft/60', ci === 0 ? 'border-l border-line' : '']"
              >
                {{ col.label }}
              </th>
            </template>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="row.key"
            class="border-t border-line-soft"
            :class="row.key === 'total' ? 'bg-admin-bg' : 'adm-row'"
          >
            <td class="px-5.5 py-3 text-adm-base text-secondary-900" :class="row.key === 'total' ? 'font-display font-bold' : 'font-semibold'">
              <span class="inline-flex items-center gap-1.5">
                {{ row.label }}
                <TooltipCore :value="row.hint" tag="span" position="top" class="text-secondary-400 inline-flex">
                  <HeroCore :path="mdiInformationOutline" class="size-3.5" />
                </TooltipCore>
              </span>
            </td>
            <template v-for="c in group" :key="c.currency ?? '—'">
              <td
                v-for="(col, ci) in COLUMNS"
                :key="col.key"
                class="px-3 py-3 text-right font-mono text-adm-sm whitespace-nowrap"
                :class="[
                  ci === 0 ? 'border-l border-line text-secondary-500' : 'text-secondary-900',
                  col.key === 'pending_formatted' && cell(row, c.currency).pending > 0 ? 'text-danger-DEFAULT font-bold' : '',
                  col.key === 'collected_formatted' || row.key === 'total' ? 'font-bold' : '',
                  col.key === 'cancelled_formatted' && cell(row, c.currency).cancelled === 0 ? 'text-secondary-400' : '',
                ]"
              >
                {{ cell(row, c.currency)[col.key] }}
              </td>
            </template>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
