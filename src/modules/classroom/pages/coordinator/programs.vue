<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useAsyncLoad } from "@/shared/composables/useAsyncLoad";
import coordinatorService from "../../services/coordinator.service";
import type { ProgramDTO } from "../../dto/coordinator.dto";
import ProgramCard from "../../components/coordinator/program-card.vue";
import {
  AulaEmpty,
  AulaLoadError,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
  AulaPill,
} from "../../components/ui";

const {
  data,
  loading,
  failed,
  run: load,
} = useAsyncLoad(() => coordinatorService.programs());
const programs = computed<ProgramDTO[]>(() => data.value ?? []);

/** Cursos que piden atención: sin clases generadas o con pesos que no suman 100%. */
const issues = computed(() => {
  const courses = programs.value.flatMap((p) => p.courses);

  return {
    noSessions: courses.filter((c) => !c.sessions_count).length,
    badWeights: courses.filter((c) => c.weights_ok === false).length,
  };
});

onMounted(load);
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="ESTRUCTURA ACADÉMICA"
      title="Programas y cursos por grupo"
      sub="Cada fila es un curso dentro de un grupo: su docente, su horario, sus clases generadas y la suma de pesos de sus evaluaciones."
    />

    <AulaSkeleton v-if="loading" kind="table" :rows="4" />

    <AulaLoadError
      v-else-if="failed"
      title="No pudimos cargar los programas"
      @retry="load"
    />

    <template v-else>
      <template v-if="programs.length">
        <div class="flex flex-wrap gap-2 mb-4">
          <AulaPill tone="neutral" size="sm"
            >{{ programs.length }} grupos vigentes</AulaPill
          >
          <AulaPill v-if="issues.noSessions" tone="warning" size="sm">
            {{ issues.noSessions }}
            {{
              issues.noSessions === 1
                ? "curso sin clases generadas"
                : "cursos sin clases generadas"
            }}
          </AulaPill>
          <AulaPill v-if="issues.badWeights" tone="warning" size="sm">
            {{ issues.badWeights }}
            {{
              issues.badWeights === 1
                ? "curso con pesos incorrectos"
                : "cursos con pesos incorrectos"
            }}
          </AulaPill>
          <AulaPill
            v-if="!issues.noSessions && !issues.badWeights"
            tone="success"
            size="sm"
          >
            Todo en orden
          </AulaPill>
        </div>
        <div class="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
          <ProgramCard
            v-for="program in programs"
            :key="program.id"
            :program="program"
          />
        </div>
      </template>

      <AulaEmpty
        v-else
        title="No hay grupos vigentes"
        sub="Cuando se publique una oferta, aparecerá acá con sus cursos, docentes y horarios."
      />

      <AulaNotice tone="info" class="mt-4">
        La generación de clases desde el horario y la edición del cuadro de
        evaluación se hacen desde el panel administrativo.
      </AulaNotice>
    </template>
  </div>
</template>
