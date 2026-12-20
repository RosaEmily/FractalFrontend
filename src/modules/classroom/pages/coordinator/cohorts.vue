<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useAsyncLoad } from "@/shared/composables/useAsyncLoad";
import coordinatorService, {
  QUOTA_STATE,
} from "../../services/coordinator.service";
import type { QuotaDTO } from "../../dto/coordinator.dto";
import {
  AulaEmpty,
  AulaLoadError,
  AulaPageHeader,
  AulaSkeleton,
  AulaPill,
} from "../../components/ui";
import CohortCard from "../../components/coordinator/cohort-card.vue";

const {
  data,
  loading,
  failed,
  run: load,
} = useAsyncLoad(() => coordinatorService.quotas());
const quotas = computed<QuotaDTO[]>(() => data.value ?? []);

/** Cuántos grupos hay en cada estado de cupo, solo los que existen. */
const summary = computed(() =>
  Object.entries(QUOTA_STATE)
    .map(([state, meta]) => ({
      state,
      ...meta,
      count: quotas.value.filter((q) => q.state === state).length,
    }))
    .filter((entry) => entry.count > 0),
);

onMounted(load);
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="OFERTA VIGENTE"
      title="Grupos"
      sub="Un grupo es la apertura de un programa con fechas, cupo y precio propios — la «cohorte» del modelo. El mínimo decide si se dicta; el máximo, si admite más matrículas."
    />

    <AulaSkeleton v-if="loading" kind="table" :rows="4" />

    <AulaLoadError
      v-else-if="failed"
      title="No pudimos cargar los grupos"
      @retry="load"
    />

    <template v-else-if="quotas.length">
      <div class="flex flex-wrap gap-2 mb-4">
        <AulaPill tone="neutral" size="sm"
          >{{ quotas.length }} grupos abiertos</AulaPill
        >
        <AulaPill
          v-for="entry in summary"
          :key="entry.state"
          :tone="entry.tone as never"
          size="sm"
        >
          {{ entry.count }} {{ entry.label.toLowerCase() }}
        </AulaPill>
      </div>
      <div class="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
        <CohortCard v-for="quota in quotas" :key="quota.id" :quota="quota" />
      </div>
    </template>

    <AulaEmpty
      v-else
      title="No hay grupos abiertos"
      sub="Cuando una oferta tenga su periodo de inscripción vigente, aparecerá acá con su ocupación."
    />
  </div>
</template>
