<script setup lang="ts">
import { VIEWS, type ViewId } from "../utils/footer-zones";

/** Selector de pantalla del lienzo; marca con un punto las que tienen errores. */
defineProps<{
  modelValue: ViewId;
  hasError: (id: ViewId) => boolean;
}>();
const emit = defineEmits<{ (e: "change", id: ViewId): void }>();
</script>

<template>
  <div
    class="inline-flex p-1 rounded-full bg-secondary-100 border border-line"
    role="tablist"
    aria-label="Pantallas"
  >
    <button
      v-for="v in VIEWS"
      :key="v.id"
      type="button"
      role="tab"
      :aria-selected="modelValue === v.id"
      class="px-4 py-1.5 rounded-full text-adm-sm font-medium cursor-pointer transition-colors inline-flex items-center gap-2"
      :class="
        modelValue === v.id
          ? 'bg-white text-secondary-900 shadow-sm'
          : 'text-secondary-500 hover:text-secondary-900'
      "
      @click="emit('change', v.id)"
    >
      {{ v.label }}
      <span
        v-if="hasError(v.id)"
        class="size-2 rounded-full bg-red-500"
        title="Hay campos por revisar"
      />
    </button>
  </div>
</template>
