<script setup lang="ts">
/** Cabecera de una página informativa: título y el logo animado, que sigue al ratón. */
import { ref } from 'vue'
import InfoArt from './InfoArt.vue'
import './info.css'

defineProps<{ long?: boolean }>()

const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
const art = ref<HTMLElement | null>(null)

function follow(event: PointerEvent) {
  if (still || event.pointerType !== 'mouse') return
  const r = (event.currentTarget as HTMLElement).getBoundingClientRect()
  art.value?.style.setProperty('--px', String((event.clientX - r.left) / r.width - 0.5))
  art.value?.style.setProperty('--py', String((event.clientY - r.top) / r.height - 0.5))
}
</script>

<template>
  <section class="pg-head nf-head" :class="{ long }" @pointermove="follow">
    <div class="wrap">
      <div ref="art" class="nf-in">
        <div class="pg-intro"><slot /></div>
        <InfoArt />
      </div>
    </div>
  </section>
</template>
