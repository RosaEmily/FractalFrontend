<script setup lang="ts">
/**
 * Carrusel principal. El tiempo se ve en la miniatura activa, en el anillo de
 * pausa y en segundos. Solo lo detienen el botón, el arrastre y el foco de
 * teclado: pasar el puntero no.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import HeroSlide from './HeroSlide.vue'
import HeroFilm from './HeroFilm.vue'
import HeroDock from './HeroDock.vue'
import HeroSkeleton from './HeroSkeleton.vue'
import type { Banner } from '../../models/general.model'
import type { Offer } from '../../models/offer.model'
import './hero.css'

const props = defineProps<{ banner: Banner[]; offers: Offer[]; loading: boolean; offersLoading: boolean }>()

const TIME = 7000
const hero = ref<HTMLElement | null>(null)
const film = ref<InstanceType<typeof HeroFilm> | null>(null)
const current = ref(0)
const direction = ref(1)
const elapsed = ref(0)
const stopped = ref(false)
const held = ref(false)
const now = ref(Date.now())
let dragging = false
let reduce = false

const many = computed(() => props.banner.length > 1)
const dark = computed(() => !!props.banner[current.value]?.dark)

const next = computed(() => {
  const closing = props.offers.flatMap(o => {
    const end = new Date(`${o.enrollment_end_date?.slice(0, 10)}T23:59:59`).getTime()
    return !o.is_sold_out && end > now.value ? [{ name: o.name, end }] : []
  })
  return closing.sort((a, b) => a.end - b.end)[0]
})

function sync() {
  held.value = stopped.value || dragging || !!hero.value?.querySelector(':focus-visible:not(.pause)')
}

function show(i: number, dir = i < current.value ? -1 : 1) {
  direction.value = dir
  current.value = (i + props.banner.length) % props.banner.length
  elapsed.value = 0
  sync()
}
const step = (dir: number) => show(current.value + dir, dir)

function toggle() {
  stopped.value = !stopped.value
  sync()
}
function onDrag(on: boolean) {
  dragging = on
  sync()
}

function onKey(e: KeyboardEvent) {
  const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
  if (!dir || !many.value) return
  e.preventDefault()
  // El anuncio que se va queda inerte: el foco pasa a su miniatura.
  const inSlide = (e.target as HTMLElement).closest('.slide')
  step(dir)
  if (inSlide) film.value?.focus(current.value)
}

// El fondo desenfocado acompaña al puntero y la cuadrícula de plano se ilumina a su alrededor.
function aim(x: string, y: string, mx: string, my: string) {
  for (const [key, value] of Object.entries({ '--x': x, '--y': y, '--mx': mx, '--my': my })) hero.value?.style.setProperty(key, value)
}
function onMove(e: PointerEvent) {
  if (reduce || e.pointerType !== 'mouse' || !hero.value) return
  const box = hero.value.getBoundingClientRect()
  const x = e.clientX - box.left
  const y = e.clientY - box.top
  aim(`${x}px`, `${y}px`, (x / box.width - .5).toFixed(3), (y / box.height - .5).toFixed(3))
}
const onLeave = () => aim('-30rem', '-30rem', '0', '0')

watch(() => props.banner, () => {
  current.value = 0
  elapsed.value = 0
})

let timer: ReturnType<typeof setInterval>
onMounted(() => {
  // Con «reducir movimiento» arranca en pausa.
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  stopped.value = reduce
  timer = setInterval(() => {
    if (Date.now() - now.value >= 1000) now.value = Date.now()
    if (!many.value) return
    sync()
    if (!held.value && (elapsed.value += 100) >= TIME) show(current.value + 1, 1)
  }, 100)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <HeroSkeleton v-if="loading" />
  <section
    v-else-if="banner.length"
    ref="hero"
    class="hero"
    :class="{ 'is-dark': dark }"
    :style="{ '--dir': direction }"
    aria-roledescription="carrusel"
    @keydown="onKey"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <svg width="0" height="0" aria-hidden="true" style="position: absolute">
      <filter id="hero-plan" color-interpolation-filters="sRGB">
        <feColorMatrix type="saturate" values="0" />
        <feGaussianBlur stdDeviation=".7" />
        <feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" />
        <feColorMatrix values="5 0 0 0 .12 0 4 0 0 .1 0 0 3 0 .08 0 0 0 1 0" />
      </filter>
    </svg>

    <div class="slides">
      <HeroSlide
        v-for="(slide, i) in banner"
        :key="slide.id"
        :slide="slide"
        :active="i === current"
        :draggable="many"
        @drag="onDrag"
        @swipe="step"
      />
    </div>

    <div v-if="many || next || offersLoading" class="hero-bar">
      <HeroFilm
        v-if="many"
        ref="film"
        :banner="banner"
        :current="current"
        :progress="elapsed / TIME"
        :seconds="Math.ceil((TIME - elapsed) / 1000)"
        :held="held"
        :stopped="stopped"
        @go="show"
        @step="step"
        @toggle="toggle"
      />
      <HeroDock v-if="offersLoading" />
      <HeroDock v-else-if="next" :name="next.name" :remaining="next.end - now" />
    </div>
  </section>
</template>
