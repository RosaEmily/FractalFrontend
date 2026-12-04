<script setup lang="ts">
import { ATTENDANCE_OPTIONS, BULK_CLASS } from "./attendance";

defineProps<{ count: number; saving: boolean }>();

defineEmits<{ mark: [value: number]; cancel: [] }>();
</script>

<template>
  <!--
    Barra de acciones masivas: aparece solo con selección, pegada al
    borde inferior para no perderse al hacer scroll en una lista
    larga (es donde el diseño la coloca).
  -->
  <div
    class="sticky bottom-4 z-5 flex items-center gap-3.5 flex-wrap px-4.5 py-3 rounded-adm-md bg-secondary-900 shadow-lg mt-3"
  >
    <span class="text-adm-base font-semibold text-white">
      {{ count }}
      {{ count === 1 ? "seleccionado" : "seleccionados" }}
    </span>

    <div class="flex gap-2 ml-auto">
      <button
        v-for="option in ATTENDANCE_OPTIONS"
        :key="option.value"
        type="button"
        class="cursor-pointer px-3.5 py-2 rounded-pill text-adm-sm font-semibold text-white"
        :class="BULK_CLASS[option.tone]"
        :disabled="saving"
        @click="$emit('mark', option.value)"
      >
        {{ option.label }}
      </button>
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
