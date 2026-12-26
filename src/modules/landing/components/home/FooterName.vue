<script setup lang="ts">
/**
 * Nombre gigante del pie: ocupa justo el ancho de la página, las letras entran al
 * verse, una ola naranja las recorre y suben cerca del puntero.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{ name: string }>()

/* Va por palabras: en una línea en escritorio y una por línea en móvil. */
const words = computed(() => {
  let i = 0
  return props.name.split(/\s+/).filter(Boolean).map((word) => [...word].map((char) => ({ char, i: i++ })))
})

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const box = ref<HTMLElement | null>(null)

/* El ancho de las letras cambia con el tamaño (eje óptico): se ajusta en varios pasos,
   con tope de alto para que en pantallas bajas no tape el resto del pie. */
function fill(el: HTMLElement, width: number, capped: boolean) {
  let size = 100
  for (let n = 0; n < 4; n++) {
    el.style.fontSize = `${size}px`
    size *= width / el.offsetWidth
  }
  el.style.fontSize = `${capped ? Math.min(size, Math.max(96, window.innerHeight * 0.34)) : size}px`
}

function fit() {
  const line = box.value?.querySelector('p')
  if (!box.value || !line) return
  const width = box.value.clientWidth
  const parts = [...line.querySelectorAll<HTMLElement>('b')]
  const stacked = getComputedStyle(line).display === 'block'
  line.style.fontSize = ''
  parts.forEach((w) => { w.style.fontSize = '' })
  if (stacked) parts.forEach((w) => fill(w, width, false))
  else fill(line, width, true)
}

function near(x: number | null) {
  if (reduce) return
  box.value?.querySelectorAll('span').forEach((letter) => {
    const r = letter.getBoundingClientRect()
    const value = x === null ? 0 : Math.max(0, 1 - Math.abs(x - r.left - r.width / 2) / 180)
    letter.style.setProperty('--near', value.toFixed(2))
  })
}

let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null

watch(words, fit, { flush: 'post' })

onMounted(() => {
  const el = box.value!
  if (!reduce) el.classList.add('pie-anim')
  let width = 0
  ro = new ResizeObserver(() => {
    if (el.clientWidth === width) return
    width = el.clientWidth
    fit()
  })
  ro.observe(el)
  document.fonts.load('800 100px "Bricolage Grotesque"').then(fit)
  io = new IntersectionObserver((entries) => el.classList.toggle('seen', !!entries[entries.length - 1]?.isIntersecting), { threshold: 0.3 })
  io.observe(el)
})

onBeforeUnmount(() => {
  io?.disconnect()
  ro?.disconnect()
})
</script>

<template>
  <div ref="box" class="giant" aria-hidden="true" @pointermove="near($event.clientX)" @pointerleave="near(null)">
    <p>
      <b v-for="(word, w) in words" :key="w" class="pie-word">
        <span v-for="letter in word" :key="letter.i" :style="{ '--i': letter.i }">{{ letter.char }}</span>
      </b>
    </p>
  </div>
</template>
