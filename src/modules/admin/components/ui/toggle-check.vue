<script setup lang="ts">
import { CheckboxCore } from "@/shared/components";

/**
 * Casilla del sistema con etiqueta y pista (`AulaCheck` del diseño).
 * Usa el Checkbox de PrimeVue (`CheckboxCore`): input nativo accesible con la
 * caja estilada por tokens.
 */
const props = withDefaults(
  defineProps<{
    label: string;
    hint?: string | null;
    on?: boolean;
    /** Se muestra el valor pero no se puede cambiar (modo lectura). */
    disabled?: boolean;
  }>(),
  { on: false, disabled: false },
);

defineEmits<{ toggle: [value: boolean] }>();
</script>

<template>
  <label
    class="inline-flex items-start gap-2.5 text-left"
    :class="props.disabled ? 'cursor-default opacity-60' : 'cursor-pointer'"
  >
    <CheckboxCore
      class="mt-px shrink-0"
      :model-value="props.on"
      :disabled="props.disabled"
      @update:model-value="$emit('toggle', $event)"
    />

    <span>
      <span class="block text-adm-sm text-secondary-900">{{ label }}</span>
      <span v-if="hint" class="mt-0.5 block text-adm-xs text-secondary-400">
        {{ hint }}
      </span>
    </span>
  </label>
</template>
