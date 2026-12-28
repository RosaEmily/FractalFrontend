<script setup lang="ts">
/** Cifras de la ficha: se dibujan, cuentan al entrar y vuelven a contar al pasar el puntero. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const shown = ref<Record<string, number>>({})
const frames: Record<string, number> = {}

function count(key: string, to: number) {
  if (reduce || frames[key]) return
  const t0 = performance.now()
  const step = (now: number) => {
    const k = Math.max(0, Math.min(1, (now - t0) / 900))
    shown.value[key] = Math.max(1, Math.round(to * (1 - (1 - k) ** 3)))
    frames[key] = k < 1 ? requestAnimationFrame(step) : 0
  }
  frames[key] = requestAnimationFrame(step)
}

const countAll = () => figures.value.forEach((f) => count(f.key, f.value))
onMounted(countAll)
watch(() => props.teacher, () => {
  Object.values(frames).forEach(cancelAnimationFrame)
  Object.keys(frames).forEach((key) => delete frames[key])
  shown.value = {}
  countAll()
})
onBeforeUnmount(() => Object.values(frames).forEach(cancelAnimationFrame))
</script>

<template>
  <div v-if="figures.length" class="dc-figs" :style="{ '--cols': figures.length }">
    <figure v-for="(f, n) in figures" :key="f.key" :style="{ '--n': n }" :class="f.key" data-live @pointerenter="count(f.key, f.value)">
      <svg viewBox="0 0 320 180" aria-hidden="true">
        <path v-for="(d, i) in PATHS[f.key]" :key="d" :style="{ '--i': i }" pathLength="1" :d="d" />
        <path v-for="(d, i) in PATHS[f.key]" :key="`run-${d}`" class="run" :style="{ '--i': i }" pathLength="1" :d="d" />
      </svg>
      <figcaption>
        <b>{{ shown[f.key] ?? f.value }}{{ f.plus }}</b>
        <span>{{ f.value === 1 ? f.one : f.many }}</span>
      </figcaption>
    </figure>
  </div>
</template>
