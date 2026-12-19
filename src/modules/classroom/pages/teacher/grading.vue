<script setup lang="ts">
import { mdiAccountGroupOutline, mdiChartBoxOutline } from "@mdi/js";
import {
  AulaCard,
  AulaCourseSelect,
  AulaEmpty,
  AulaLoadError,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
  AulaStat,
} from "../../components/ui";
import GradingHeaderRow from "../../components/grading/grading-header-row.vue";
import GradingStudentRow from "../../components/grading/grading-student-row.vue";
import GradingFeedbackRow from "../../components/grading/grading-feedback-row.vue";
import GradingTotalsRow from "../../components/grading/grading-totals-row.vue";
import GradingBulkBar from "../../components/grading/grading-bulk-bar.vue";
import { useGrading } from "../../composables/useGrading";

const {
  courses,
  groups,
  data,
  selectedCourse,
  loading,
  loadingTable,
  loadFailed,
  coursesFailed,
  init,
  reload,
  saving,
  edits,
  editing,
  isEditing,
  selectedRows,
  allRowsSelected,
  toggleAllRows,
  toggleRow,
  isFailing,
  isTaken,
  cellKey,
  gridColumns,
  gridMinWidth,
  scaleText,
  courseName,
  missing,
  averages,
  scoreOf,
  onEdit,
  openFeedback,
  toggleFeedback,
  openRow,
  openEvaluationName,
  openEvaluationId,
  openFeedbackValue,
  feedbackOf,
  onFeedback,
  saveEditing,
  saveSelected,
} = useGrading();
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="CALIFICACIÓN"
      title="Registro de notas"
      :sub="`Se registra curso por curso: los pesos vienen del cuadro de evaluación de ese curso y aquí solo pones nota y comentario por alumno. ${scaleText}.`"
    />

    <AulaSkeleton v-if="loading" kind="page" :rows="5" />

    <AulaLoadError
      v-else-if="coursesFailed"
      title="No pudimos cargar tus cursos"
      @retry="init"
    />

    <AulaEmpty
      v-else-if="!courses.length"
      title="Sin cursos asignados"
      sub="Cuando coordinación te asigne un curso, sus alumnos y notas aparecerán acá."
    />

    <template v-else>
      <AulaCourseSelect
        v-model="selectedCourse"
        :groups="groups"
        :filter="(c) => !c.acta_blocked"
        disabled-hint="Sin cuadro de evaluación"
      />

      <AulaSkeleton v-if="loadingTable" kind="table" :rows="8" />

      <AulaLoadError
        v-else-if="loadFailed"
        title="No pudimos cargar el registro de notas"
        @retry="reload"
      />

      <template v-else-if="data">
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-3 mb-5">
          <AulaStat label="Alumnos" :value="data.totals.students || '—'" />
          <AulaStat
            label="Evaluaciones"
            :value="data.evaluations.length || '—'"
            :delta="`suman ${data.totals.weight_total}%`"
            :tone="data.totals.weights_ok ? 'success' : 'danger'"
          />
          <AulaStat
            label="Notas por registrar"
            :value="missing || '—'"
            :delta="missing ? 'celdas vacías' : 'todo calificado'"
            :tone="missing ? 'warning' : 'success'"
          />
        </div>

        <AulaNotice
          v-if="missing"
          tone="warning"
          class="mb-4"
          :title="`${missing} notas sin registrar en ${courseName}`"
        >
          Corresponden a evaluaciones ya rendidas. Mientras falten, esos alumnos
          ven su promedio solo sobre el peso evaluado y el acta no se puede
          cerrar.
        </AulaNotice>

        <!--
          ⚠️ GRID, no `<table>`: el diseño (`AulaRow`, `shell.jsx:348`) reparte
          con `2.25rem minmax(12.5rem,1fr) [5.75rem…] 6.875rem 3.5rem`, y ese `1fr` de Alumno
          es quien absorbe el sobrante. Una tabla hace lo contrario —reparte
          entre las columnas sin ancho—, así que las notas se ensanchaban y la
          columna Alumno quedaba vacía. Parchearlo con `w-full` funcionaba a
          medias; el grid es lo que el diseño define.
        -->
        <AulaCard
          v-if="data.students.length && data.evaluations.length"
          pad="none"
        >
          <div class="overflow-x-auto">
            <div :style="{ minWidth: `${gridMinWidth}px` }">
              <GradingHeaderRow
                :evaluations="data.evaluations"
                :grid-columns="gridColumns"
                :all-rows-selected="allRowsSelected"
                :editing-all="editing === 'ALL'"
                :saving="saving"
                @toggle-all="toggleAllRows"
                @save-all="saveEditing()"
                @edit-all="editing = 'ALL'"
              />

              <template
                v-for="(student, index) in data.students"
                :key="student.enrollment_course_id"
              >
                <GradingStudentRow
                  :student="student"
                  :index="index"
                  :evaluations="data.evaluations"
                  :grid-columns="gridColumns"
                  :checked="selectedRows.includes(student.document_number)"
                  :editing="isEditing(student.document_number)"
                  :saving="saving"
                  :edits="edits"
                  :is-taken="isTaken"
                  :is-failing="isFailing"
                  :score-of="scoreOf"
                  :feedback-of="feedbackOf"
                  :cell-key="cellKey"
                  @toggle="toggleRow(student.document_number)"
                  @edit="
                    (evaluationId, value) =>
                      onEdit(student.enrollment_course_id, evaluationId, value)
                  "
                  @toggle-feedback="
                    (evaluationId) =>
                      toggleFeedback(student.enrollment_course_id, evaluationId)
                  "
                  @save="saveEditing(student.document_number)"
                  @start-edit="editing = student.document_number"
                />

                <GradingFeedbackRow
                  v-if="openRow === student.document_number"
                  :evaluation-name="openEvaluationName"
                  :value="openFeedbackValue(index)"
                  @update="
                    onFeedback(
                      student.enrollment_course_id,
                      openEvaluationId!,
                      $event ?? '',
                    )
                  "
                  @close="openFeedback = null"
                />
              </template>

              <GradingTotalsRow
                :evaluations="data.evaluations"
                :grid-columns="gridColumns"
                :averages="averages"
                :weight-total="data.totals.weight_total"
              />
            </div>
          </div>
        </AulaCard>
        <GradingBulkBar
          v-if="selectedRows.length"
          :count="selectedRows.length"
          :saving="saving"
          @save="saveSelected"
          @cancel="selectedRows = []"
        />

        <!--
          ⚠️ Condiciones EXPLÍCITAS, no `v-else`: la barra flotante de arriba
          lleva su propio `v-if`, así que rompe la cadena de la tabla y estos
          `v-else` encadenaban con ELLA — el estado vacío se pintaba debajo de
          una tabla llena de alumnos.
        -->
        <AulaEmpty
          v-if="!data.evaluations.length"
          :icon="mdiChartBoxOutline"
          title="Sin cuadro de evaluación"
          sub="Define primero las evaluaciones del curso; recién entonces se pueden registrar notas."
        />

        <AulaEmpty
          v-else-if="!data.students.length"
          :icon="mdiAccountGroupOutline"
          title="Sin alumnos matriculados"
          sub="Este curso todavía no tiene alumnos en su grupo."
        />

        <!--
          Sin botón de guardado suelto: se guarda con el ✓ de la fila, el de la
          cabecera ("Editar todo") o la barra de selección múltiple.
        -->
        <p
          v-if="data.students.length && data.evaluations.length"
          class="text-adm-sm text-secondary-400 mt-4"
        >
          Selecciona con el checkbox para guardar en grupo, o usa el lápiz de
          una fila para editarla y guardarla sola. Las columnas en crema son
          evaluaciones que aún no se rinden.
        </p>
      </template>
    </template>
  </div>
</template>
