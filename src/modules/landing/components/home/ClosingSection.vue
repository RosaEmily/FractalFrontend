<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useSiteContact } from '../../composables/useSiteContact'
import './cierre.css'

const { phone, whatsappHref } = useSiteContact()

/* Ciudad isométrica: cada torre tiene 10 pisos dibujados y muestra los de su nivel.
   Sobran torres a propósito: las que no caben en la fila quedan recortadas. */
const LEVELS = [2, 4, 3, 6, 4, 5, 2, 7, 5, 3]
const floors = Array.from({ length: 10 }, (_, f) => {
  const y = 170 - f * 16
  return `M2 ${y}l50-22l35 15.4l-50 22zM2 ${y}v16M52 ${y - 22}v16M87 ${y - 6.6}v16M37 ${y + 15.4}v16`
})

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const fine = window.matchMedia('(pointer: fine)').matches
const box = ref<HTMLElement | null>(null)

/** Las torres cercanas al puntero (o al dedo) suben hasta su último piso. */
function near(x: number | null) {
  if (reduce) return
  box.value?.querySelectorAll<SVGElement>('.pie-city svg').forEach((tower) => {
    const r = tower.getBoundingClientRect()
    const value = x === null ? 0 : Math.max(0, 1 - Math.abs(x - r.left - r.width / 2) / 260)
    tower.style.setProperty('--pie-near', value.toFixed(2))
  })
}

/** El botón blanco sigue un poco al puntero. */
function pull(event: PointerEvent) {
  if (reduce || !fine) return
  const el = event.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  el.style.transform = `translate(${(event.clientX - r.left - r.width / 2) * 0.15}px,${(event.clientY - r.top - r.height / 2) * 0.25}px)`
}
const release = (event: PointerEvent) => { (event.currentTarget as HTMLElement).style.transform = '' }

let io: IntersectionObserver | null = null
onMounted(() => {
  /* classList y no `:class`: el mismo elemento es `.rv` y Vue borraría `.in`. */
  io = new IntersectionObserver((entries) => box.value?.classList.toggle('pie-live', !!entries[entries.length - 1]?.isIntersecting))
  io.observe(box.value!)
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <section id="contacto" class="cta">
    <div
      ref="box" class="box rv"
      @pointermove="near($event.clientX)" @pointerdown="near($event.clientX)"
      @pointerleave="near(null)" @pointercancel="near(null)"
    >
      <div class="wrap pie-pitch">
        <h2>Tu obra empieza con una llamada.</h2>
        <div>
          <p>Cuéntanos en qué trabajas y a dónde quieres llegar: un asesor te ayuda a elegir el programa que va contigo.</p>
          <div class="go">
            <RouterLink to="/contact" class="btn white" @pointermove="pull" @pointerleave="release">Quiero que me llamen</RouterLink>
            <a v-if="whatsappHref()" class="btn ghost" :href="whatsappHref()!" target="_blank" rel="noopener noreferrer">
              Prefiero WhatsApp<template v-if="phone"> · {{ phone }}</template>
            </a>
          </div>
        </div>
      </div>
      <div class="pie-city" aria-hidden="true">
        <svg v-for="i in 30" :key="i" viewBox="0 0 90 202" :style="{ '--base': LEVELS[(i - 1) % 10], '--i': i - 1 }">
          <path v-for="(d, f) in floors" :key="f" :style="{ '--f': f }" :d="d" />
        </svg>
      </div>
    </div>
  </section>
</template>
