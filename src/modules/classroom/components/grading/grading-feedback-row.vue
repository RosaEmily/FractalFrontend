<script setup lang="ts">
import { TextAreaCore } from "@/shared/components";

defineProps<{
  evaluationName: string;
  value: string;
}>();

defineEmits<{
  (e: "update", value: string | null): void;
  (e: "close"): void;
}>();
</script>

<template>
  <!--
    Comentario en una FILA PROPIA, no en un popover flotante: un
    `absolute` lo recorta el `overflow-x-auto` del contenedor.
  -->
  <div class="border-t border-line-soft bg-surface-page px-[1.125rem] py-3">
    <span
      class="mb-1.5 block font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
    >
      Comentario · {{ evaluationName }}
    </span>
    <TextAreaCore
      :model-value="value"
      :rows="2"
      placeholder="Feedback para el alumno…"
      :maxlength="1000"
      @update:model-value="$emit('update', $event)"
    />
    <div class="mt-1.5 text-right">
      <button
        type="button"
        class="cursor-pointer text-adm-sm font-semibold text-primary-600"
        @click="$emit('close')"
      >
        Listo
      </button>
    </div>
  </div>
</template>
