<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiChevronLeft, mdiChevronRight } from "@mdi/js";

defineProps<{
  view: "week" | "month" | "list";
  /** Rango visible («14 dic – 20 dic 2026», «diciembre 2026»). */
  title: string;
}>();

defineEmits<{
  "update:view": [view: "week" | "month" | "list"];
  shift: [direction: 1 | -1];
  today: [];
}>();

const VIEWS = [
  { key: "week", label: "Semana" },
  { key: "month", label: "Mes" },
  { key: "list", label: "Lista" },
] as const;
</script>

<template>
  <div class="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
    <template v-if="view !== 'list'">
      <button
        type="button"
        class="cursor-pointer max-md:min-h-11 rounded-pill border border-line bg-surface-paper px-4 py-1.5 text-adm-sm font-semibold text-secondary-700 transition-colors hover:border-primary-500 hover:text-primary-600"
        @click="$emit('today')"
      >
        Hoy
      </button>
      <div class="flex items-center">
        <button
          type="button"
          class="adm-icon-btn inline-flex items-center justify-center max-lg:size-11"
          :aria-label="view === 'week' ? 'Semana anterior' : 'Mes anterior'"
          @click="$emit('shift', -1)"
        >
          <HeroCore :path="mdiChevronLeft" class="size-5 text-secondary-500" />
        </button>
        <button
          type="button"
          class="adm-icon-btn inline-flex items-center justify-center max-lg:size-11"
          :aria-label="view === 'week' ? 'Semana siguiente' : 'Mes siguiente'"
          @click="$emit('shift', 1)"
        >
          <HeroCore :path="mdiChevronRight" class="size-5 text-secondary-500" />
        </button>
      </div>
      <h2
        class="font-display text-adm-xl font-bold capitalize tracking-tight text-secondary-900"
      >
        {{ title }}
      </h2>
    </template>

    <!-- Selector de vista: segmentado, como en los calendarios profesionales -->
    <div
      class="ml-auto inline-flex rounded-pill border border-line bg-surface-paper p-0.5"
      role="tablist"
      aria-label="Vista del cronograma"
    >
      <button
        v-for="item in VIEWS"
        :key="item.key"
        type="button"
        role="tab"
        :aria-selected="view === item.key"
        class="cursor-pointer max-md:min-h-11 rounded-pill px-3.5 py-1 text-adm-sm transition-colors"
        :class="
          view === item.key
            ? 'bg-accent-soft font-semibold text-primary-600'
            : 'text-secondary-500 hover:text-secondary-900'
        "
        @click="$emit('update:view', item.key)"
      >
        {{ item.label }}
      </button>
    </div>
  </div>
</template>
