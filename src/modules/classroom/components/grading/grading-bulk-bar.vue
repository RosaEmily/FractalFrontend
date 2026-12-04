<script setup lang="ts">
import { ButtonCore } from "@/shared/components";

defineProps<{
  count: number;
  saving: boolean;
}>();

defineEmits<{
  (e: "save"): void;
  (e: "cancel"): void;
}>();
</script>

<template>
  <!--
    Guardado en lote: se marcan varias filas en edición y se guardan de
    una vez. Pegada abajo, porque la tabla se hace larga.
  -->
  <div
    class="sticky bottom-4 z-5 flex items-center gap-3.5 flex-wrap px-4.5 py-3 rounded-adm-md bg-secondary-900 shadow-lg mt-3"
  >
    <span class="text-adm-base font-semibold text-white">
      {{ count }}
      {{ count === 1 ? "seleccionado" : "seleccionados" }}
    </span>

    <div class="flex gap-2 ml-auto items-center">
      <ButtonCore
        :label="`Guardar seleccionados (${count})`"
        class="w-auto"
        size="small"
        :loading="saving"
        @click="$emit('save')"
      />
      <button
        type="button"
        class="cursor-pointer px-3 py-2 rounded-pill text-adm-sm font-semibold text-white opacity-70"
        @click="$emit('cancel')"
      >
        Cancelar
      </button>
    </div>
  </div>
</template>
