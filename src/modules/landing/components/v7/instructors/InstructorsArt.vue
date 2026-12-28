<script setup lang="ts">
/** Cifras de la cabecera con su dibujo: casco, capas y barras. Sin dato no hay figura. */
import { computed } from 'vue'
import type { TeacherList } from '../../../models/teacher.model'

const props = defineProps<{ stats?: TeacherList['stats']; loading?: boolean }>()

const NAMES = {
  teachers: ['docente', 'docentes'],
  specialties: ['especialidad', 'especialidades'],
  avgYears: ['año de experiencia en promedio', 'años de experiencia en promedio'],
} as const

const figures = computed(() =>
  (['teachers', 'specialties', 'avgYears'] as const).flatMap((key, n) => {
    const value = Math.round(props.stats?.[key] ?? 0)
    if (!props.loading && !value) return []
    return [{ key, n, value: props.loading ? '··' : String(value), label: NAMES[key][!props.loading && value === 1 ? 0 : 1] }]
  }),
)
</script>

<template>
  <div class="pg-art in-art" :style="{ '--cols': figures.length }">
    <figure v-for="f in figures" :key="f.key" :style="{ '--n': f.n }">
      <svg v-if="f.key === 'teachers'" viewBox="0 0 320 230" aria-hidden="true">
        <g class="helmet" style="transform-origin: 160px 120px">
          <path class="d" style="--i: 0" pathLength="1" d="M78 150c0-55 36-92 82-92s82 37 82 92" />
          <path class="d" style="--i: 1" pathLength="1" d="M58 150h204v20H58z" />
          <path class="d" style="--i: 2" pathLength="1" d="M138 62V44h44v18" />
          <path class="d thin" style="--i: 3" pathLength="1" d="M138 62v62M182 62v62" />
          <path class="ray" d="M160 26V4M96 46L80 30M224 46l16-16" />
        </g>
        <path class="d thin" style="--i: 4" pathLength="1" d="M50 196h220M50 190v12M270 190v12" />
      </svg>
      <svg v-else-if="f.key === 'specialties'" viewBox="0 0 320 230" aria-hidden="true">
        <g class="layer"><path class="d" style="--i: 0" pathLength="1" d="M160 128l110 40-110 40-110-40z" /></g>
        <g class="layer"><path class="d" style="--i: 2" pathLength="1" d="M160 78l110 40-110 40-110-40z" /></g>
        <g class="layer"><path class="d" style="--i: 4" pathLength="1" d="M160 28l110 40-110 40-110-40z" /></g>
        <path class="d thin" style="--i: 5" pathLength="1" d="M50 68v100M270 68v100" />
      </svg>
      <svg v-else viewBox="0 0 320 230" aria-hidden="true">
        <path class="d" style="--i: 0" pathLength="1" d="M40 185h240" />
        <g class="bar" style="animation-delay: 0s"><path class="d" style="--i: 1" pathLength="1" d="M55 185v-35h40v35" /></g>
        <g class="bar" style="animation-delay: 0.2s"><path class="d" style="--i: 2" pathLength="1" d="M120 185v-65h40v65" /></g>
        <g class="bar" style="animation-delay: 0.4s"><path class="d" style="--i: 3" pathLength="1" d="M185 185V85h40v100" /></g>
        <g class="bar" style="animation-delay: 0.6s"><path class="d" style="--i: 4" pathLength="1" d="M250 185V45h30v140" /></g>
        <path class="d thin" style="--i: 4" pathLength="1" d="M55 112L225 36M225 36l-22-2M225 36l-12 19" />
        <circle class="runner" r="7" />
      </svg>
      <figcaption><b>{{ f.value }}</b><span>{{ f.label }}</span></figcaption>
    </figure>
  </div>
</template>
