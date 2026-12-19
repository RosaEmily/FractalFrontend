<script setup lang="ts">
import { ButtonCore } from "@/shared/components";

defineProps<{
  dirty: number;
  saving: boolean;
}>();

defineEmits<{
  (e: "save"): void;
  (e: "discard"): void;
}>();
</script>

<template>
  <!-- Barra de captura: siempre dice cuánto falta guardar y deja salir. -->
  <div
    class="sticky bottom-4 z-5 mt-3 flex flex-wrap items-center gap-3.5 rounded-adm-md bg-secondary-900 px-4.5 py-3 shadow-lg"
  >
    <span class="text-adm-base font-semibold text-white">
      {{
        dirty
          ? `${dirty} ${dirty === 1 ? "cambio sin guardar" : "cambios sin guardar"}`
          : "Escribe las notas: Enter baja al siguiente alumno"
      }}
    </span>
    <div class="ml-auto flex items-center gap-2">
      <button
        type="button"
        class="cursor-pointer rounded-pill px-3 py-2 text-adm-sm font-semibold text-white opacity-80 hover:opacity-100"
        :disabled="saving"
        @click="$emit('discard')"
      >
        {{ dirty ? "Descartar" : "Salir" }}
      </button>
      <ButtonCore
        label="Guardar notas"
        class="!w-auto"
        size="small"
        :loading="saving"
        :disabled="!dirty"
        @click="$emit('save')"
      />
    </div>
  </div>
</template>
