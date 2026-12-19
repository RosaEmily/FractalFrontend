<script setup lang="ts">
import { provide } from "vue";
import {
  AulaCourseSelect,
  AulaEmpty,
  AulaLoadError,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
import EvaluationsRulesCard from "../../components/evaluations/evaluations-rules-card.vue";
import EvaluationsScaleCard from "../../components/evaluations/evaluations-scale-card.vue";
import EvaluationsStats from "../../components/evaluations/evaluations-stats.vue";
import EvaluationsTable from "../../components/evaluations/evaluations-table.vue";
import {
  evaluationsBoardKey,
  useEvaluationsBoard,
} from "../../composables/useEvaluationsBoard";

const board = useEvaluationsBoard();
provide(evaluationsBoardKey, board);

const {
  courses,
  groups,
  selectedCourse,
  loading,
  loadingTable,
  loadFailed,
  coursesFailed,
  init,
  reload,
  rows,
  draftOk,
  draftWeight,
  rowsError,
} = board;
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="ESTRUCTURA DEL CURSO"
      title="Cuadro de evaluación"
      sub="Se define curso por curso: qué se evalúa y cuánto pesa cada evaluación. Los pesos deben sumar 100% para poder cerrar el acta, y el alumno ve el cuadro antes de rendir."
    />

    <AulaSkeleton v-if="loading" kind="page" :rows="4" />

    <AulaLoadError
      v-else-if="coursesFailed"
      title="No pudimos cargar tus cursos"
      @retry="init"
    />

    <AulaEmpty
      v-else-if="!courses.length"
      title="Sin cursos asignados"
      sub="Cuando coordinación te asigne un curso podrás definir su cuadro de evaluación."
    />

    <template v-else>
      <AulaCourseSelect
        v-model="selectedCourse"
        :groups="groups"
        disabled-hint="Aún no cargado"
      />

      <AulaSkeleton v-if="loadingTable" kind="table" :rows="4" />

      <AulaLoadError
        v-else-if="loadFailed"
        title="No pudimos cargar el cuadro"
        sub="Revisa tu conexión e inténtalo de nuevo. No se puede editar hasta que cargue."
        @retry="reload"
      />

      <template v-else>
        <!-- Acciones arriba, como el diseño: el cuadro SIEMPRE es editable. -->
        <EvaluationsStats />

        <!--
          El diseño titula el aviso con la suma y deja la consecuencia debajo:
          "faltan 5%" no dice por qué importa.
        -->
        <AulaNotice
          v-if="rows.length && !draftOk"
          tone="danger"
          :title="`Los pesos suman ${draftWeight}%, no 100%`"
          class="mb-4"
        >
          Mientras no sumen 100% no puedes cerrar el acta del curso, y la nota
          que ve el alumno se calcula solo sobre el peso ya evaluado.
        </AulaNotice>

        <!-- El resto de validaciones (nombre, tipo, escala) van sin título. -->
        <AulaNotice
          v-else-if="rowsError"
          tone="danger"
          class="mb-4"
        >
          {{ rowsError }}
        </AulaNotice>

        <EvaluationsTable />

        <div class="grid grid-cols-1 gap-3.5 lg:grid-cols-2 mt-5">
          <EvaluationsScaleCard />
          <EvaluationsRulesCard />
        </div>
      </template>
    </template>
  </div>
</template>
