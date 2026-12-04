<script setup lang="ts">
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/vue/24/outline";
import {
  IMPORT_LIMITS,
  type PreviewRow,
  type RowFilter,
} from "@/modules/admin/modules/people/shared/import/types";

defineProps<{
  step: number;
  rows: PreviewRow[];
  filter: RowFilter;
  page: number;
  pages: number;
  visibleTotal: number;
  busy: boolean;
  number: (value: number) => string;
  statusLabel: (row: PreviewRow) => string;
}>();
const emit = defineEmits<{
  changePage: [next: number, filter?: RowFilter];
}>();
</script>

<template>
  <div class="import-table-panel">
    <div class="import-table-toolbar">
      <h3>{{ step === 2 ? "Vista previa" : "Detalle de resultados" }}</h3>
      <div class="import-filters" role="group" aria-label="Filtrar registros">
        <button
          :class="{ selected: filter === 'all' }"
          :disabled="busy"
          @click="emit('changePage', 0, 'all')"
        >
          Todos</button
        ><button
          v-if="step === 2"
          :class="{ selected: filter === 'valid' }"
          :disabled="busy"
          @click="emit('changePage', 0, 'valid')"
        >
          Listos</button
        ><button
          :class="{ selected: filter === 'invalid' }"
          :disabled="busy"
          @click="emit('changePage', 0, 'invalid')"
        >
          Con errores
        </button>
      </div>
    </div>
    <div class="import-table-scroll">
      <table>
        <thead>
          <tr>
            <th>FILA</th>
            <th>PERSONA</th>
            <th>CORREO</th>
            <th>ESTADO</th>
            <th>OBSERVACIONES</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.n">
            <td class="font-mono text-secondary-400">
              {{ number(row.n) }}
            </td>
            <td>
              <b>{{ row.raw.first_name }} {{ row.raw.last_name }}</b>
            </td>
            <td>{{ row.raw.email }}</td>
            <td>
              <span class="import-badge" :class="row.status"
                ><span />{{ statusLabel(row) }}</span
              >
            </td>
            <td class="import-detail">
              {{
                row.detail ||
                (step === 2
                  ? "Datos completos y sin duplicados en el archivo."
                  : "En espera de procesamiento.")
              }}
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="5" class="import-empty">
              No hay registros en este filtro.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="import-pagination">
      <span
        >{{ visibleTotal ? number(page * IMPORT_LIMITS.pageSize + 1) : 0 }}–{{
          number(Math.min((page + 1) * IMPORT_LIMITS.pageSize, visibleTotal))
        }}
        de {{ number(visibleTotal) }} registros</span
      >
      <div>
        <button
          aria-label="Página anterior"
          :disabled="page === 0 || busy"
          @click="emit('changePage', page - 1)"
        >
          <ChevronLeftIcon class="size-4" /></button
        ><span>{{ page + 1 }} / {{ number(pages) }}</span
        ><button
          aria-label="Página siguiente"
          :disabled="page + 1 >= pages || busy"
          @click="emit('changePage', page + 1)"
        >
          <ChevronRightIcon class="size-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped src="./review-table.css"></style>
