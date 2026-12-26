<script setup lang="ts">
/** Volver arriba, flotante: aparece al pasar la primera pantalla del contenedor con scroll. */
import { onBeforeUnmount, ref, watch } from 'vue'
import { useLandingScroller } from '../../composables/useLandingScroller'
import './back-to-top.css'

const scroller = useLandingScroller()
const show = ref(false)

const sync = () => {
  const el = scroller.value
  show.value = !!el && el.scrollTop > el.clientHeight * 0.9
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
  <button type="button" class="to-top" :class="{ show }" aria-label="Volver arriba" @click="goTop">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
  </button>
</template>
