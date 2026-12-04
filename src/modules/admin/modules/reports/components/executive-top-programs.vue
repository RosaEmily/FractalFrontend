<script setup lang="ts">
import type { ExecutiveReportDTO } from "../dto/management.dto";
import ReportSection from "./report-section.vue";

defineProps<{
  groups: ExecutiveReportDTO["top_programs"];
  loading: boolean;
}>();
</script>

<template>
    <ReportSection
      title="Programas que más cobraron"
      hint="Los 3 primeros de cada moneda; no se comparan montos entre monedas"
      :loading="loading"
    >
      <div class="grid grid-cols-1 gap-0 md:grid-cols-2 xl:grid-cols-3">
        <div
          v-for="group in groups"
          :key="group.currency ?? '—'"
          class="px-5.5 py-4 border-b border-line-soft md:border-r"
        >
          <div class="flex items-center gap-2 mb-2.5">
            <span class="font-mono text-adm-sm font-bold text-primary-500 bg-accent-soft px-2 py-0.5 rounded-adm-sm">
              {{ group.symbol }}
            </span>
            <span class="text-adm-sm font-semibold text-secondary-700">{{ group.name }}</span>
          </div>
          <ol class="list-none m-0 p-0 flex flex-col gap-2">
            <li
              v-for="(item, index) in group.items"
              :key="item.offer_id"
              class="flex items-baseline justify-between gap-3"
            >
              <span class="text-adm-base text-secondary-900 truncate">
                <span class="font-mono text-adm-xs text-secondary-400 mr-1.5">{{ index + 1 }}</span>{{ item.offer_name }}
              </span>
              <span class="font-mono text-adm-sm font-bold text-secondary-900 shrink-0">{{ item.formatted }}</span>
            </li>
          </ol>
        </div>
      </div>
    </ReportSection>
</template>
