<script setup lang="ts">
/** Volver arriba, flotante: aparece al pasar la primera pantalla del contenedor con scroll. */
import { onBeforeUnmount, ref, watch } from 'vue'
import { useLandingScroller } from '../../composables/useLandingScroller'
import './back-to-top.css'

const scroller = useLandingScroller()
const show = ref(false)
/* Cuánto asoma la franja final del pie: el botón se levanta para no taparla. */
const lift = ref(0)

const sync = () => {
  const el = scroller.value
  show.value = !!el && el.scrollTop > el.clientHeight * 0.9
  const legal = el?.querySelector('footer.end .legal')
  lift.value = legal ? Math.max(0, window.innerHeight - legal.getBoundingClientRect().top) : 0
}

let target: HTMLElement | null = null
function unbind() {
  target?.removeEventListener('scroll', sync)
  window.removeEventListener('resize', sync)
}
watch(scroller, (el) => {
  unbind()
  target = el
  el?.addEventListener('scroll', sync, { passive: true })
  window.addEventListener('resize', sync)
  sync()
}, { immediate: true })
onBeforeUnmount(unbind)

function goTop() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  scroller.value?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
}
</script>

<template>
  <button type="button" class="to-top" :class="{ show }" aria-label="Volver arriba" :style="{ marginBottom: `${lift}px` }" @click="goTop">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
  </button>
</template>
