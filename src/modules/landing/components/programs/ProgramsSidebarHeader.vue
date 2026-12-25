<script setup lang="ts">
import { mdiRestore, mdiTuneVariant } from "@mdi/js";
import { HeroCore } from "@/shared/components";

defineProps<{ activeFilterCount: number }>()
defineEmits<{ clear: [] }>()
</script>

<template>
<!-- Sidebar header -->
<div class="flex shrink-0 items-center justify-between px-6 py-4 border-b border-line">
  <span class="font-display text-[0.9375rem] font-bold text-secondary-900 flex items-center gap-2.5">
    <span class="w-7.5 h-7.5 rounded-md bg-accent-tint text-primary-600 flex items-center justify-center shrink-0">
      <HeroCore :path="mdiTuneVariant" class="size-4" />
    </span>
    Filtros
  </span>
  <button
    v-if="activeFilterCount > 0"
    type="button"
    class="h-8 px-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-accent-tint bg-accent-soft font-body text-caption font-semibold text-primary-600 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
    @click="$emit('clear')"
  >
    <HeroCore :path="mdiRestore" class="size-3.5" />
    Limpiar
  </button>
</div>
</template>
