<script setup lang="ts">
import type { Zone } from "../utils/footer-zones";

/** Atajos a las mismas zonas, para teclado y para las que el lienzo no muestra. */
defineProps<{
  zones: Zone[];
  active: string | null;
  hasError: (zone: Zone) => boolean;
}>();
const emit = defineEmits<{ (e: "select", id: string): void }>();
</script>

<template>
  <div class="flex flex-wrap items-center gap-2" aria-label="Partes editables">
    <span
      class="text-adm-xs font-semibold uppercase tracking-wide text-secondary-400 mr-1"
      >Partes</span
    >
    <button
      v-for="z in zones"
      :key="z.id"
      type="button"
      class="px-3 py-1 rounded-full border text-adm-sm cursor-pointer transition-colors inline-flex items-center gap-2"
      :class="
        active === z.id
          ? 'border-primary-500 text-primary-500 bg-primary-500/10'
          : 'border-line bg-white text-secondary-600 hover:border-primary-500'
      "
      @click="emit('select', z.id)"
    >
      {{ z.label }}
      <span v-if="hasError(z)" class="size-2 rounded-full bg-red-500" />
    </button>
  </div>
</template>
