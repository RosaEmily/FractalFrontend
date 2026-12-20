<script setup lang="ts">
import { computed } from "vue";
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import {
  mdiCashMultiple,
  mdiClipboardTextOutline,
  mdiPlayCircleOutline,
  mdiSchoolOutline,
} from "@mdi/js";
import { useDashboard } from "../composables/useDashboard";
import BlockError from "../components/block-error.vue";
import StatCard from "../components/stat-card.vue";
import AttentionPanel from "../components/attention-panel.vue";
import ClassesToday from "../components/classes-today.vue";
import QuotasPanel from "../components/quotas-panel.vue";

const userStore = useUserStore();

const { stats, attention, criticalCount, classes, quotas, loading, failed, retry } =
  useDashboard();

/** Primer nombre, para el saludo. */
const firstName = computed(() => userStore.firstName.trim().split(" ")[0]);

/**
 * Cobrado del mes. Pueden convivir varias monedas y nunca se suman: la API las
 * entrega ordenadas (la principal primero, `isMain`), cada una con su símbolo.
 */
const revenueRows = computed(() => stats.value?.revenue ?? []);

// El texto del monto lo arma la API con el símbolo de `currencies`.
const revenueValue = computed(() => revenueRows.value[0]?.formatted ?? "—");

const revenueChange = computed(() => ({
  percent: revenueRows.value[0]?.percent ?? null,
  suffix: "vs. mes previo",
}));

// Con varias monedas se rotula la principal y cada otra va en su fila con su variación.
const revenueLabel = computed(() =>
  revenueRows.value.length > 1 ? (revenueRows.value[0]?.name ?? null) : null,
);

const revenueExtra = computed(() =>
  revenueRows.value.slice(1).map((row) => ({
    label: row.name,
    text: row.formatted,
    percent: row.percent,
  })),
);

const enrollmentsHint = computed(() => {
  const enrollments = stats.value?.enrollments;
  if (!enrollments) return null;
  if (!enrollments.previous) return "sin matrículas el mes previo";

  const delta = enrollments.delta;
  return `${delta >= 0 ? "+" : ""}${delta} vs. mes previo`;
});

const approvalValue = computed(() => {
  const rate = stats.value?.approval.rate;
  // null = todavía no hay notas; un 0% se leería como "todos desaprobaron".
  return rate === null || rate === undefined ? "—" : `${rate}%`;
});

const approvalHint = computed(() => {
  const approval = stats.value?.approval;
  if (!approval?.total) return "sin notas finales cargadas";
  return `${approval.total} ${approval.total === 1 ? "nota final" : "notas finales"}`;
});

/** Resumen del día bajo el saludo. */
const summary = computed(() => {
  // Sin los datos no se afirma nada: "0 clases" sería una cifra falsa.
  if (loading.value.classes || loading.value.attention) return "";
  if (failed.value.classes || failed.value.attention) return "No pudimos cargar el resumen del día.";
  const parts: string[] = [];

  parts.push(
    classes.value.length === 1
      ? "Hoy se dicta 1 clase"
      : `Hoy se dictan ${classes.value.length} clases`,
  );

  if (attention.value.length) {
    parts.push(
      attention.value.length === 1
        ? "y hay 1 asunto que requiere tu atención"
        : `y hay ${attention.value.length} asuntos que requieren tu atención`,
    );
  } else {
    parts.push("y no hay asuntos pendientes");
  }

  return `${parts.join(" ")}.`;
});
</script>

<template>
  <div class="flex flex-col gap-3.5">
    <!-- Saludo -->
    <section
      class="relative overflow-hidden border border-line rounded-adm-xl px-5 sm:px-8 py-7 bg-linear-135 from-accent-soft to-admin-bg"
    >
      <div
        class="absolute -right-20 -top-22 size-65 rounded-full bg-accent-tint opacity-55 pointer-events-none"
      />
      <div class="relative">
        <span
          class="font-mono text-adm-xs text-primary-500 tracking-[0.08em] font-semibold"
        >
          PANEL ADMINISTRATIVO
        </span>
        <h1
          class="font-display text-[1.75rem] sm:text-[2.375rem] font-bold leading-tight tracking-tight mt-2.5 text-secondary-900"
        >
          Hola<template v-if="firstName">, <span class="text-primary-500">{{ firstName }}</span></template
          >.
        </h1>
        <span
          v-if="!summary"
          class="adm-skeleton block h-4.5 w-96 max-w-full rounded-adm-sm mt-2.5"
          aria-busy="true"
          aria-label="Cargando resumen"
        />
        <p v-else class="text-adm-md text-secondary-500 mt-2.5 max-w-155">
          {{ summary }}
        </p>
      </div>
    </section>

    <!-- Los 4 números -->
    <section
      v-if="failed.stats"
      class="bg-surface-paper border border-line rounded-adm-lg shadow-sm"
    >
      <BlockError
        message="No se pudieron cargar los indicadores del mes."
        @retry="retry('stats')"
      />
    </section>
    <section v-else class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        :icon="mdiCashMultiple"
        :value="revenueValue"
        label="Cobrado este mes"
        :value-label="revenueLabel"
        :change="revenueRows.length ? revenueChange : undefined"
        :hint="revenueRows.length ? null : 'sin cobros este mes'"
        :extra="revenueExtra"
        :loading="loading.stats"
        tone="success"
      />
      <StatCard
        :icon="mdiClipboardTextOutline"
        :value="stats?.enrollments.current ?? 0"
        label="Matrículas del mes"
        :hint="enrollmentsHint"
        :loading="loading.stats"
        tone="accent"
      />
      <StatCard
        :icon="mdiPlayCircleOutline"
        :value="stats?.offers.active ?? 0"
        label="Cohortes en curso"
        :hint="
          stats?.offers.closingSoon
            ? `${stats.offers.closingSoon} cierran matrícula pronto`
            : null
        "
        :loading="loading.stats"
        tone="info"
      />
      <StatCard
        :icon="mdiSchoolOutline"
        :value="approvalValue"
        label="Tasa de aprobación"
        :hint="approvalHint"
        :loading="loading.stats"
        tone="amber"
      />
    </section>

    <AttentionPanel
      :items="attention"
      :critical-count="criticalCount"
      :loading="loading.attention"
      :failed="failed.attention"
      @retry="retry('attention')"
    />

    <section class="grid grid-cols-1 gap-3.5 xl:grid-cols-[1.35fr_1fr]">
      <ClassesToday
        :items="classes"
        :loading="loading.classes"
        :failed="failed.classes"
        @retry="retry('classes')"
      />
      <QuotasPanel
        :items="quotas"
        :loading="loading.quotas"
        :failed="failed.quotas"
        @retry="retry('quotas')"
      />
    </section>
  </div>
</template>
