<script setup lang="ts">
/** Cifras de la ficha: se dibujan una vez. */
import { computed } from 'vue'
import type { TeacherDetail } from '../../../models/teacher.model'

const props = defineProps<{ teacher: TeacherDetail }>()

const PATHS = {
  years: ['M78 130c0-55 36-92 82-92s82 37 82 92', 'M58 130h204v20H58z', 'M138 42V24h44v18M138 42v62M182 42v62'],
  courses: ['M50 40h100c6 0 10 4 10 10v110c0-6-4-10-10-10H50z', 'M270 40H170c-6 0-10 4-10 10v110c0-6 4-10 10-10h100z', 'M72 70h60M72 95h60M188 70h60M188 95h60'],
  programs: ['M160 100l110 30-110 30-110-30z', 'M160 62l110 30-110 30-110-30z', 'M160 24l110 30-110 30-110-30z'],
} as const

const figures = computed(() =>
  [
    { key: 'years' as const, value: props.teacher.experience_years, one: 'año de experiencia', many: 'años de experiencia', plus: '+' },
    { key: 'courses' as const, value: props.teacher.courses.length, one: 'curso que dicta', many: 'cursos que dicta', plus: '' },
    { key: 'programs' as const, value: props.teacher.programs_count, one: 'programa asociado', many: 'programas asociados', plus: '' },
  ].filter((f) => f.value > 0),
)
</script>

<template>
  <div v-if="figures.length" class="dc-figs" :style="{ '--cols': figures.length }">
    <figure v-for="(f, n) in figures" :key="f.key" :style="{ '--n': n }" :class="f.key">
      <svg viewBox="0 0 320 180" aria-hidden="true">
        <path v-for="(d, i) in PATHS[f.key]" :key="d" :style="{ '--i': i }" pathLength="1" :d="d" />
      </svg>
      <figcaption>
        <b>{{ f.value }}{{ f.plus }}</b>
        <span>{{ f.value === 1 ? f.one : f.many }}</span>
      </figcaption>
    </figure>
  </div>
</template>
