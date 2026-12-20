<script setup lang="ts">
import { mdiCheck } from "@mdi/js";
import { HeroCore } from "@/shared/components";

defineProps<{
  courses: { name: string; hidden: boolean; dot: string; tone: string }[];
}>();

defineEmits<{
  toggle: [name: string];
  reset: [];
}>();
</script>

<template>
  <div
    class="mb-3 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
    role="group"
    aria-label="Filtrar por curso"
  >
    <span
      class="shrink-0 font-mono text-adm-xs uppercase tracking-wider text-secondary-400"
    >
      Cursos
    </span>

    <button
      v-for="course in courses"
      :key="course.name"
      type="button"
      :aria-pressed="!course.hidden"
      class="flex shrink-0 items-center gap-1.5 rounded-pill border px-3 py-1.5 text-adm-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary-500 sm:max-w-full"
      :class="
        course.hidden
          ? 'border-dashed border-line-strong bg-transparent text-secondary-400 hover:bg-surface-cream'
          : `${course.tone} text-secondary-900`
      "
      v-tooltip.top="
        course.hidden ? 'Mostrar este curso' : 'Ocultar este curso'
      "
      @click="$emit('toggle', course.name)"
    >
      <span
        class="flex size-4 shrink-0 items-center justify-center rounded-full"
        :class="
          course.hidden
            ? 'border border-line-strong'
            : `${course.dot} text-white`
        "
      >
        <HeroCore v-if="!course.hidden" :path="mdiCheck" size="11" />
      </span>
      <span class="truncate" :class="{ 'line-through': course.hidden }">
        {{ course.name }}
      </span>
    </button>

    <button
      v-if="courses.some((course) => course.hidden)"
      type="button"
      class="shrink-0 rounded-pill px-2 py-1 text-adm-sm font-semibold text-primary-600 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500"
      @click="$emit('reset')"
    >
      Mostrar todos
    </button>
  </div>
</template>
