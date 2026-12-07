<script setup lang="ts">
import { computed, ref } from "vue";
import dayjs from "dayjs";
import { ButtonCore, DatePicketCore, HeroCore } from "@/shared/components";
import { mdiFileDelimited, mdiFileExcel, mdiFilterOutline } from "@mdi/js";

const props = defineProps<{
  /** Fechas iniciales; por defecto el año en curso, como el diseño. */
  from?: string;
  to?: string;
  loading?: boolean;
  /** Deshabilita la exportación cuando no hay filas. */
  canExport?: boolean;
  /** Exportación en curso (la genera la API). */
  exporting?: boolean;
  /** Un solo selector, "Fecha de corte" (resumen ejecutivo), en vez de Desde y Hasta. */
  cutoff?: boolean;
}>();

const emit = defineEmits<{
  (e: "apply", range: { from: string; to: string }): void;
  (e: "export", format: "xlsx" | "csv"): void;
}>();

// Hora local: con `toISOString()` (UTC) en Lima, de noche "hoy" ya sería mañana.
const startOfYear = dayjs().startOf("year").format("YYYY-MM-DD");
const today = dayjs().format("YYYY-MM-DD");

const from = ref<string>(props.from ?? startOfYear);
const to = ref<string>(props.to ?? today);

/*
 * Los reportes miran lo ya ocurrido (cobros, matrículas, notas, asistencia):
 * no hay datos con fecha futura, así que "Hasta" no pasa de hoy y el rango
 * no puede quedar invertido (Desde ≤ Hasta).
 */
const toDate = (value: string) => dayjs(value).toDate();
const maxFrom = computed(() => toDate(to.value));
const minTo = computed(() => toDate(from.value));
const maxToday = dayjs().endOf("day").toDate();

const apply = () => emit("apply", { from: from.value, to: to.value });
</script>

<template>
  <div class="rf-bar">
    <div class="rf-fields">
      <div v-if="!cutoff">
        <span class="rf-label">DESDE</span>
        <DatePicketCore
          v-model="from"
          class="w-full"
          :max-date="maxFrom"
          dayjs-format-value="YYYY-MM-DD"
          :manual-input="false"
          input-class="caret-transparent cursor-pointer"
        />
      </div>

      <div>
        <span class="rf-label">{{ cutoff ? "FECHA DE CORTE" : "HASTA" }}</span>
        <DatePicketCore
          v-model="to"
          class="w-full"
          :min-date="cutoff ? undefined : minTo"
          :max-date="maxToday"
          dayjs-format-value="YYYY-MM-DD"
          :manual-input="false"
          input-class="caret-transparent cursor-pointer"
        />
      </div>

      <!-- Filtro propio de cada reporte (moneda, cohorte, tipo…) -->
      <slot name="extra" />
    </div>

    <div class="rf-actions">
      <ButtonCore class="!w-auto" label="Aplicar" :loading="loading" @click="apply">
        <template #icon>
          <HeroCore :path="mdiFilterOutline" class="size-3.5" />
        </template>
      </ButtonCore>

      <span class="rf-divider" aria-hidden="true"></span>

      <ButtonCore
        class="!w-auto"
        severity="secondary"
        variant="outlined"
        label="Excel"
        :disabled="!canExport"
        :loading="exporting"
        @click="emit('export', 'xlsx')"
      >
        <template #icon>
          <HeroCore :path="mdiFileExcel" class="size-3.5" />
        </template>
      </ButtonCore>

      <ButtonCore
        class="!w-auto"
        severity="secondary"
        variant="outlined"
        label="CSV"
        :disabled="!canExport || exporting"
        @click="emit('export', 'csv')"
      >
        <template #icon>
          <HeroCore :path="mdiFileDelimited" class="size-3.5" />
        </template>
      </ButtonCore>
    </div>
  </div>
</template>

<style scoped src="./report-filters.css"></style>
