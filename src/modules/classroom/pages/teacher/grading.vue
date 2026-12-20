<script setup lang="ts">
import { mdiAccountGroupOutline, mdiChartBoxOutline } from "@mdi/js";
import {
  AulaCard,
  AulaCourseSelect,
  AulaEmpty,
  AulaLoadError,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
import GradingHeaderRow from "../../components/grading/grading-header-row.vue";
import GradingStudentRow from "../../components/grading/grading-student-row.vue";
import GradingFeedbackRow from "../../components/grading/grading-feedback-row.vue";
import GradingTotalsRow from "../../components/grading/grading-totals-row.vue";
import GradingBulkBar from "../../components/grading/grading-bulk-bar.vue";
import GradingSummary from "../../components/grading/grading-summary.vue";
import GradingSaveBar from "../../components/grading/grading-save-bar.vue";
import { onGradeEnter } from "../../composables/useGradingKeyboard";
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
  dirtyCount,
  discard,
} = useGrading();
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="CALIFICACIÓN"
      title="Registro de notas"
      :sub="`Elige el curso y escribe las notas de cada alumno. ${scaleText}.`"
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
        <GradingSummary
          v-if="data.students.length && data.evaluations.length"
          :students="data.totals.students"
          :evaluations="data.evaluations.length"
          :weight-total="data.totals.weight_total"
          :weights-ok="data.totals.weights_ok"
          :missing="missing"
          :capturing="editing === 'ALL'"
          @capture="editing = 'ALL'"
        />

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
            <div
              data-grade-grid
              :style="{ minWidth: `${gridMinWidth}px` }"
              @keydown="onGradeEnter"
            >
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
                  :checked="selectedRows.includes(student.enrollment_course_id)"
                  :editing="isEditing(student.enrollment_course_id)"
                  :saving="saving"
                  :edits="edits"
                  :is-taken="isTaken"
                  :is-failing="isFailing"
                  :score-of="scoreOf"
                  :feedback-of="feedbackOf"
                  :cell-key="cellKey"
                  @toggle="toggleRow(student.enrollment_course_id)"
                  @edit="
                    (evaluationId, value) =>
                      onEdit(student.enrollment_course_id, evaluationId, value)
                  "
                  @toggle-feedback="
                    (evaluationId) =>
                      toggleFeedback(student.enrollment_course_id, evaluationId)
                  "
                  @save="saveEditing(student.enrollment_course_id)"
                  @start-edit="editing = student.enrollment_course_id"
                />

                <GradingFeedbackRow
                  v-if="openRow === student.enrollment_course_id"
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
        <GradingSaveBar
          v-if="editing === 'ALL'"
          :dirty="dirtyCount"
          :saving="saving"
          @save="saveEditing()"
          @discard="discard"
        />
        <GradingBulkBar
          v-else-if="selectedRows.length"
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
        >
          <RouterLink
            :to="{ name: 'classroom-teacher-evaluations' }"
            class="inline-flex rounded-pill bg-primary-500 px-4 py-2 text-adm-base font-semibold text-white hover:bg-primary-600"
          >
            Ir al cuadro de evaluación
          </RouterLink>
        </AulaEmpty>

        <AulaEmpty
          v-else-if="!data.students.length"
          :icon="mdiAccountGroupOutline"
          title="Sin alumnos matriculados"
          sub="Este curso todavía no tiene alumnos en su grupo."
        />

        <p
          v-if="
            data.students.length && data.evaluations.length && editing !== 'ALL'
          "
          class="mt-4 text-adm-sm text-secondary-400"
        >
          Pulsa «Registrar notas» para llenar toda la tabla, o el lápiz de una
          fila para editar solo a ese alumno. Las columnas en crema son
          evaluaciones que aún no se rinden.
        </p>
      </template>
    </template>
  </div>
</template>
