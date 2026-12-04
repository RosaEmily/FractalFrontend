<script setup lang="ts">
/**
 * Campos del paso "Calendario": inicio de clases, resumen de la matrícula y
 * rango de clases. El estado y los cálculos viven en la página.
 */
import { InputNumberCore, DatePicketCore } from "@/shared/components";
import { dayLabel } from "../../utils/offer-form";

defineProps<{
  classStart: string | null;
  classStartError: string | null;
  today: Date;
  enrollmentOpen: string | null;
  enrollmentClose: string | null;
  daysBefore: number;
  lastClass: string | null;
  weeks: number | null;
  fieldError?: string;
  /** Añade "el día antes de la primera clase." tras la fecha de cierre. */
  closesDayBefore?: boolean;
}>();

const daysOpen = defineModel<boolean>("daysOpen", { required: true });

const emit = defineEmits<{
  classStart: [value: unknown];
  daysBefore: [value: unknown];
}>();
</script>

<template>
  <DatePicketCore
    :model-value="classStart"
    label="Inicio de clases"
    required
    hint-label="Ancla del cronograma: todo lo demás se calcula desde aquí."
    dayjs-format-value="YYYY-MM-DD"
    dayjs-format-input="DD/MM/YYYY"
    :show-time="false"
    :min-date="today"
    :invalid="!!classStartError"
    :message-error="classStartError"
    @update:model-value="emit('classStart', $event)"
  />

  <div
    v-if="classStart"
    class="rounded-adm-sm border border-line-soft bg-admin-bg px-3.5 py-2.5 text-adm-sm text-secondary-500"
  >
    <p>
      La matrícula abre el
      <strong class="text-secondary-900">{{ dayLabel(enrollmentOpen) }}</strong>
      y cierra el
      <template v-if="closesDayBefore">
        <strong class="text-secondary-900">{{ dayLabel(enrollmentClose) }}</strong>,
        el día antes de la primera clase.
      </template>
      <template v-else>
        <strong class="text-secondary-900">{{ dayLabel(enrollmentClose) }}</strong>.
      </template>
      <button
        type="button"
        class="ml-1 cursor-pointer font-semibold text-primary-600"
        @click="daysOpen = !daysOpen"
      >
        {{ daysOpen ? "Listo" : "Cambiar" }}
      </button>
    </p>
    <div v-if="daysOpen" class="mt-2 flex items-center gap-2">
      <span>Abre</span>
      <InputNumberCore
        class="w-20"
        :model-value="daysBefore"
        :min="0"
        :max="120"
        @update:model-value="emit('daysBefore', $event)"
      />
      <span>días antes del inicio de clases</span>
    </div>
    <p v-if="fieldError" class="mt-1 text-danger-DEFAULT">
      {{ fieldError }}
    </p>
  </div>

  <div v-if="classStart" class="flex flex-wrap gap-[1.125rem] pt-1">
    <div>
      <p class="font-mono text-[0.594rem] uppercase tracking-[0.05em] text-secondary-400">Clases</p>
      <p class="mt-0.5 text-adm-base font-bold text-secondary-900">
        {{ dayLabel(classStart) }} – {{ dayLabel(lastClass) }}
      </p>
    </div>
    <div>
      <p class="font-mono text-[0.594rem] uppercase tracking-[0.05em] text-secondary-400">
        Duración total
      </p>
      <p class="mt-0.5 text-adm-base font-bold text-secondary-900">
        {{ weeks ? `${weeks} semanas` : "—" }}
      </p>
    </div>
  </div>
</template>
