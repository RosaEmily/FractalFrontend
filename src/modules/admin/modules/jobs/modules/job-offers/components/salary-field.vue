<script setup lang="ts">
import { computed, ref, watch } from "vue";

import { InputNumberCore, SelectCore } from "@/shared/components";
import { formatSalary, parseSalary, SALARY_PERIODS, type Salary } from "../salary";

defineProps<{ messageError?: string | null }>();
const model = defineModel<string | null | undefined>({ default: null });

const empty = (): Salary => ({ min: null, max: null, period: "mensual" });
const salary = ref<Salary>(empty());
let emitted: string | null | undefined;

// Solo se relee lo que llega de fuera: lo tecleado no debe saltar de campo.
watch(
  model,
  (value) => {
    if (value !== emitted) salary.value = parseSalary(value) ?? empty();
  },
  { immediate: true },
);

const update = (change: Partial<Salary>) => {
  const next = { ...salary.value, ...change };
  // Cambiar solo el periodo no borra un texto antiguo que no se pudo separar.
  const untouched = next.min === null && next.max === null && !("min" in change || "max" in change);
  salary.value = next;
  if (untouched) return;
  emitted = formatSalary(next);
  model.value = emitted;
};

const legacy = computed(() => (model.value && !parseSalary(model.value) ? model.value : null));
const periods = SALARY_PERIODS.map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));
const amountProps = {
  prefix: "S/ ",
  locale: "en-US",
  useGrouping: true,
  showButtons: false,
  min: 0,
  max: 9_999_999,
  maxFractionDigits: 2,
  placeholder: "S/ 0",
};
</script>

<template>
  <div class="contents">
    <InputNumberCore
      v-bind="amountProps"
      :model-value="salary.min"
      label="Salario desde"
      :invalid="!!messageError"
      :message-error="messageError"
      :messages-info="legacy ? `Guardado: «${legacy}». Un monto lo reemplaza.` : null"
      @update:model-value="(value) => update({ min: value })"
    />
    <InputNumberCore
      v-bind="amountProps"
      :model-value="salary.max"
      label="Hasta"
      hint-label="Opcional."
      :invalid="!!messageError"
      @update:model-value="(value) => update({ max: value })"
    />
    <SelectCore
      :model-value="salary.period"
      label="Periodo"
      :options="periods"
      option-label="label"
      option-value="value"
      @update:model-value="(value) => update({ period: value as Salary['period'] })"
    />
  </div>
</template>
