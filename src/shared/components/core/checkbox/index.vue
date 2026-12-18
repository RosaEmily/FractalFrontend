<script setup lang="ts">
import { computed } from "vue";
import Checkbox from "primevue/checkbox";
import type { CheckboxCoreEmits, CheckboxCoreProps } from "./type";

/**
 * Casilla binaria del sistema (PrimeVue Checkbox). Medidas y colores del
 * diseño (`AulaCheck`): 19px, radio 5px, borde 1.5px `line` y, marcada,
 * relleno `primary-500` con check blanco.
 */
const props = withDefaults(defineProps<CheckboxCoreProps>(), {
  modelValue: false,
});
const emit = defineEmits<CheckboxCoreEmits>();

const dt = computed(() => ({
  width: "1.188rem",
  height: "1.188rem",
  borderRadius: "0.313rem",
  background: "var(--color-surface-paper)",
  borderColor: "var(--color-line)",
  hoverBorderColor: "var(--color-secondary-300)",
  checkedBackground: "var(--color-primary-500)",
  checkedBorderColor: "var(--color-primary-500)",
  checkedHoverBackground: "var(--color-primary-600)",
  checkedHoverBorderColor: "var(--color-primary-600)",
  icon: {
    size: "0.75rem",
    checkedColor: "var(--color-surface-paper)",
    checkedHoverColor: "var(--color-surface-paper)",
  },
  ...props.dt,
}));
</script>
<template>
  <Checkbox
    binary
    :model-value="props.modelValue"
    :input-id="props.inputId"
    :aria-label="props.ariaLabel"
    :aria-labelledby="props.ariaLabelledby"
    :invalid="props.invalid"
    :disabled="props.disabled"
    :readonly="props.readonly"
    :dt="dt"
    :pt="{ box: { class: 'border-[1.5px]!' }, ...props.pt }"
    :pt-options="props.ptOptions"
    :unstyled="props.unstyled"
    @update:model-value="emit('update:model-value', $event)"
  />
</template>
