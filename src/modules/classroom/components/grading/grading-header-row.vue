<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiCheck, mdiPencilOutline } from "@mdi/js";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import type { CourseEvaluationDTO } from "../../dto/teacher.dto";
import { AulaSpinner } from "../ui";

defineProps<{
  evaluations: CourseEvaluationDTO[];
  gridColumns: string;
  allRowsSelected: boolean;
  editingAll: boolean;
  saving: boolean;
}>();

defineEmits<{
  (e: "toggle-all"): void;
  (e: "save-all"): void;
  (e: "edit-all"): void;
}>();
</script>

<template>
  <!-- Cabecera -->
  <div
    class="grid items-center gap-3.5 bg-surface-page px-4.5 py-3.25 font-mono text-[0.656rem] font-semibold uppercase tracking-[0.05em] text-secondary-400"
    :style="{ gridTemplateColumns: gridColumns }"
  >
    <ToggleCheck label="" :on="allRowsSelected" @toggle="$emit('toggle-all')" />
    <span>Alumno</span>
    <!--
      Nombre y peso en la MISMA línea separados por `·`, como el
      diseño.
    -->
    <span
      v-for="evaluation in evaluations"
      :key="evaluation.id"
      class="text-center"
    >
      {{ evaluation.name }} · {{ Number(evaluation.weight) }}%
    </span>
    <span class="text-center">Acumulado</span>
    <!-- Editar todo / Guardar todo, como en el diseño. -->
    <span class="flex justify-end">
      <button
        v-if="editingAll"
        type="button"
        class="grid size-7 place-items-center rounded-pill bg-success-soft text-success-DEFAULT disabled:opacity-60"
        :class="saving ? 'cursor-default' : 'cursor-pointer'"
        :disabled="saving"
        v-tooltip.top="'Guardar todo'"
        @click="$emit('save-all')"
        aria-label="Guardar todo"
      >
        <AulaSpinner v-if="saving" :size="12" />
        <HeroCore v-else :path="mdiCheck" class="size-3.5" />
      </button>
      <button
        v-else
        type="button"
        class="grid size-7 cursor-pointer place-items-center rounded-pill text-secondary-400"
        v-tooltip.top="'Editar todo'"
        @click="$emit('edit-all')"
        aria-label="Editar todo"
      >
        <HeroCore :path="mdiPencilOutline" class="size-3.5" />
      </button>
    </span>
  </div>
</template>
