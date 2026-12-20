<script setup lang="ts">
import { ButtonCore } from "@/shared/components";

defineProps<{
  students: number;
  evaluations: number;
  weightTotal: number;
  weightsOk: boolean;
  missing: number;
  capturing: boolean;
}>();

defineEmits<{ (e: "capture"): void }>();
</script>

<template>
  <div
    class="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-adm-md border border-line bg-surface-paper px-4.5 py-3"
  >
    <dl class="flex flex-wrap items-center gap-x-5 gap-y-2 text-adm-base">
      <div class="flex items-baseline gap-1.5">
        <dt class="sr-only">Alumnos</dt>
        <dd class="font-display text-adm-xl font-extrabold text-secondary-900">
          {{ students }}
        </dd>
        <span class="text-secondary-500">{{
          students === 1 ? "alumno" : "alumnos"
        }}</span>
      </div>
      <div class="flex items-baseline gap-1.5">
        <dd class="font-display text-adm-xl font-extrabold text-secondary-900">
          {{ evaluations }}
        </dd>
        <span class="text-secondary-500">
          {{ evaluations === 1 ? "evaluación" : "evaluaciones" }}
        </span>
        <span
          class="font-mono text-adm-xs font-semibold"
          :class="weightsOk ? 'text-success-DEFAULT' : 'text-danger-DEFAULT'"
        >
          suman {{ weightTotal }}%
        </span>
      </div>
      <span
        class="rounded-pill px-2.5 py-1 text-adm-sm font-semibold"
        :class="
          missing
            ? 'bg-amber-soft text-amber-deep'
            : 'bg-success-soft text-success-DEFAULT'
        "
        v-tooltip.top="
          missing
            ? 'Mientras falten, esos alumnos ven su promedio solo sobre el peso evaluado y el acta no se puede cerrar.'
            : ''
        "
      >
        {{ missing ? `${missing} por registrar` : "Todo calificado" }}
      </span>
    </dl>

    <ButtonCore
      v-if="!capturing"
      class="!w-auto ml-auto shrink-0"
      size="small"
      label="Registrar notas"
      @click="$emit('capture')"
    />
  </div>
</template>
