<script setup lang="ts">
/** Grupo plegable del panel de filtros; `selected` avisa lo marcado aunque esté cerrado. */
import { ref, useId } from "vue";
import { mdiChevronDown } from "@mdi/js";
import { HeroCore } from "@/shared/components";

withDefaults(defineProps<{ label: string; selected?: number }>(), { selected: 0 });

const open = ref(true);
const bodyId = useId();
</script>

<template>
  <div class="border-b border-line last:border-b-0">
    <button
      type="button"
      class="flex w-full items-center justify-between gap-2 py-4 cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-primary-500"
      :aria-expanded="open"
      :aria-controls="bodyId"
      @click="open = !open"
    >
      <span class="flex items-center gap-2 font-display text-small font-bold text-secondary-900">
        {{ label }}
        <span
          v-if="selected"
          class="min-w-4 h-4 px-1 rounded-full bg-accent-soft text-primary-500 font-mono text-micro inline-flex items-center justify-center"
        >
          {{ selected }}
        </span>
      </span>
      <HeroCore
        :path="mdiChevronDown"
        class="size-4 text-secondary-400 transition-transform"
        :class="{ 'rotate-180': open }"
      />
    </button>
    <div v-show="open" :id="bodyId" class="pb-5">
      <slot />
    </div>
  </div>
</template>
