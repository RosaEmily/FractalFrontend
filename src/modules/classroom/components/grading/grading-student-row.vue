<script setup lang="ts">
import { HeroCore, InputNumberCore } from "@/shared/components";
import { mdiCheck, mdiCommentOutline, mdiPencilOutline } from "@mdi/js";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import AvatarCell from "@/modules/admin/components/ui/avatar-cell.vue";
import type {
  CourseEvaluationDTO,
  GradebookScoreDTO,
  GradebookStudentDTO,
} from "../../dto/teacher.dto";
import { AulaSpinner } from "../ui";
import { formatScore } from "../../utils/format";

defineProps<{
  student: GradebookStudentDTO;
  index: number;
  evaluations: CourseEvaluationDTO[];
  gridColumns: string;
  checked: boolean;
  editing: boolean;
  saving: boolean;
  edits: Record<string, number | null>;
  isTaken: (evaluationId: number) => boolean;
  isFailing: (score: number | null | undefined) => boolean;
  scoreOf: (
    studentIndex: number,
    evaluationId: number,
  ) => GradebookScoreDTO | null;
  feedbackOf: (studentIndex: number, evaluationId: number) => string;
  cellKey: (studentId: number, evaluationId: number) => string;
}>();

defineEmits<{
  (e: "toggle"): void;
  (e: "edit", evaluationId: number, value: number | null): void;
  (e: "toggle-feedback", evaluationId: number): void;
  (e: "save"): void;
  (e: "start-edit"): void;
}>();
</script>

<template>
  <div
    class="grid items-center gap-3.5 border-t border-line-soft px-4.5 py-3.25"
    :style="{ gridTemplateColumns: gridColumns }"
  >
    <ToggleCheck
      label=""
      :on="checked"
      :disabled="!editing"
      @toggle="$emit('toggle')"
    />

    <!--
      Avatar de iniciales + nombre, como el diseño (`AulaAvatar`).
      La segunda línea es el AVANCE, no el documento: al calificar
      importa cuánto peso lleva evaluado cada alumno.
    -->
    <AvatarCell
      :name="student.full_name"
      :secondary="`${student.evaluated_weight}% registrado`"
    />

    <div v-for="evaluation in evaluations" :key="evaluation.id" class="min-w-0">
      <!--
        En LECTURA la nota es texto centrado, no un input: una
        grilla de 30×5 con inputs vacíos parece un formulario a
        medio llenar. En rojo si no llega a la mínima.
      -->
      <span
        v-if="!editing"
        class="block text-center font-mono font-semibold"
        :class="
          isFailing(scoreOf(index, evaluation.id)?.score)
            ? 'text-danger-DEFAULT'
            : scoreOf(index, evaluation.id)?.score === null ||
                scoreOf(index, evaluation.id)?.score === undefined
              ? 'text-secondary-400'
              : 'text-secondary-900'
        "
      >
        {{
          scoreOf(index, evaluation.id)?.score ??
          (isTaken(evaluation.id) ? "—" : "sin rendir")
        }}
      </span>

      <!--
        Input e icono en una columna centrada (`gap: 4` del
        diseño). Una evaluación que aún no se rinde queda
        BLOQUEADA: si no, se carga la nota de un examen que no
        ocurrió y entra al acumulado como real.
      -->
      <div
        v-else
        class="flex flex-col items-center gap-1"
        :data-grade-col="evaluation.id"
      >
        <InputNumberCore
          :model-value="scoreOf(index, evaluation.id)?.score ?? null"
          class="aula-score w-22"
          :step="0.5"
          :min="0"
          :max="Number(evaluation.max_score)"
          :max-fraction-digits="1"
          :show-buttons="false"
          :disabled="!isTaken(evaluation.id)"
          :placeholder="isTaken(evaluation.id) ? '—' : 'sin rendir'"
          :class="[
            isTaken(evaluation.id) ? '' : 'is-pending',
            isTaken(evaluation.id) &&
            scoreOf(index, evaluation.id)?.score === null
              ? 'is-missing'
              : '',
            isFailing(scoreOf(index, evaluation.id)?.score) ? 'is-failing' : '',
            edits[cellKey(student.enrollment_course_id, evaluation.id)] !==
            undefined
              ? 'is-edited'
              : '',
          ]"
          @update:model-value="$emit('edit', evaluation.id, $event)"
        />

        <!--
          Comentario de la nota. Solo en evaluaciones RENDIDAS:
          comentar un examen que no ocurrió no tiene sentido. El
          icono se enciende cuando ya hay texto.
        -->
        <button
          v-if="isTaken(evaluation.id)"
          type="button"
          class="inline-flex cursor-pointer items-center justify-center"
          :class="
            feedbackOf(index, evaluation.id)
              ? 'text-primary-600'
              : 'text-secondary-400'
          "
          v-tooltip.top="'Comentario para el alumno'"
          @click.stop="$emit('toggle-feedback', evaluation.id)"
          aria-label="Comentario para el alumno"
        >
          <HeroCore :path="mdiCommentOutline" class="size-3.5" />
        </button>
      </div>
    </div>

    <span
      class="text-center font-display text-adm-lg font-extrabold text-secondary-900"
    >
      {{ formatScore(student.accumulated) }}
    </span>

    <!-- Editar / Guardar de la fila. -->
    <span class="flex justify-end">
      <button
        v-if="editing"
        type="button"
        class="grid size-7.5 place-items-center rounded-pill bg-success-soft text-success-DEFAULT disabled:opacity-60"
        :class="saving ? 'cursor-default' : 'cursor-pointer'"
        :disabled="saving"
        v-tooltip.top="'Guardar'"
        @click="$emit('save')"
        aria-label="Guardar"
      >
        <AulaSpinner v-if="saving" :size="13" />
        <HeroCore v-else :path="mdiCheck" class="size-3.5" />
      </button>
      <button
        v-else
        type="button"
        class="grid size-7.5 cursor-pointer place-items-center rounded-pill text-secondary-400"
        v-tooltip.top="'Editar'"
        @click="$emit('start-edit')"
        aria-label="Editar"
      >
        <HeroCore :path="mdiPencilOutline" class="size-3.5" />
      </button>
    </span>
  </div>
</template>
