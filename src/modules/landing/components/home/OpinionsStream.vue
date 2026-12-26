<script setup lang="ts">
/**
 * Opiniones en movimiento. Con ratón van en columnas; en pantallas táctiles o
 * angostas van de lado, para no trabar el scroll. Se arrastran con ratón o dedo.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Testimonial } from '../../models/testimonial.model'
import OpinionCard from './OpinionCard.vue'

const props = defineProps<{ reviews: Testimonial[] }>()

const narrow = window.matchMedia('(max-width:52rem), (pointer:coarse)')
const columns = () => [[130, 5], [105, 4], [64, 3]].find(([w]) => window.matchMedia(`(min-width:${w}rem)`).matches)?.[1] ?? 2

const row = ref(narrow.matches)
const count = ref(narrow.matches ? 1 : columns())
const box = ref<HTMLElement | null>(null)
const dragging = ref(false)

/** Cada carril lleva la lista entera y empieza en otra opinión. */
const lanes = computed(() => {
  const list = props.reviews
  return Array.from({ length: count.value }, (_, c) => {
    const from = (c * 2 + Math.floor(c / 3)) % list.length
    return [...list.slice(from), ...list.slice(0, from)]
  })
})

type Lane = { run: HTMLElement; dir: number; off: number; loop: number; speed: number }
let state: Lane[] = []

function paint() {
  for (const l of state) {
    if (!l.loop) continue
    l.off = ((l.off % l.loop) + l.loop) % l.loop
    l.run.style.transform = row.value ? `translate3d(${-l.off}px,0,0)` : `translate3d(0,${-l.off}px,0)`
  }
}

function measure() {
  const runs = [...(box.value?.querySelectorAll<HTMLElement>('.op-run') ?? [])]
  state = runs.map((run, c) => {
    const a = run.firstElementChild as HTMLElement
    const b = run.querySelector<HTMLElement>('.op-dup > blockquote')!
    const loop = row.value ? b.offsetLeft - a.offsetLeft : b.offsetTop - a.offsetTop
    /* Mismo ritmo de lectura con 6 o 60 opiniones. */
    const speed = Math.max(28, loop / (props.reviews.length * (7 + (c % 3))))
    return { run, dir: c % 2 ? -1 : 1, off: state[c]?.off ?? 0, loop, speed }
  })
  paint()
}

let drag: { p: number; t: number; v: number } | null = null
let fling = 0
let hover = false
let frame = 0
let last = 0

/** El contenido sigue al puntero. */
const shift = (d: number) => state.forEach((l) => { l.off -= d })

function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0)
  last = now
  if (!drag) {
    if (Math.abs(fling) > 30) {
      shift(fling * dt)
      fling *= Math.exp(-3 * dt)
    } else if (!hover && !box.value?.matches(':focus-visible')) {
      state.forEach((l) => { l.off += l.dir * l.speed * dt })
    }
  }
  paint()
  frame = requestAnimationFrame(tick)
}

/* Con el ratón encima se detiene para leer. */
const onEnter = (e: PointerEvent) => { hover = e.pointerType === 'mouse' }
const onLeave = () => { hover = false }

const at = (e: PointerEvent) => (row.value ? e.clientX : e.clientY)

function onDown(e: PointerEvent) {
  if (e.button) return
  drag = { p: at(e), t: e.timeStamp, v: 0 }
  fling = 0
  box.value?.setPointerCapture(e.pointerId)
  dragging.value = true
}

function onMove(e: PointerEvent) {
  if (!drag) return
  const d = at(e) - drag.p
  const dt = Math.max(8, e.timeStamp - drag.t) / 1000
  drag = { p: at(e), t: e.timeStamp, v: drag.v * 0.4 + (d / dt) * 0.6 }
  shift(d)
  paint()
}

/* Al soltar sigue con impulso. */
function onUp(e: PointerEvent) {
  if (drag && e.type === 'pointerup' && e.timeStamp - drag.t < 90) fling = Math.max(-3500, Math.min(3500, drag.v))
  drag = null
  dragging.value = false
}

function onKey(e: KeyboardEvent) {
  const keys: Record<string, number> = row.value ? { ArrowLeft: 1, ArrowRight: -1 } : { ArrowUp: 1, ArrowDown: -1 }
  const d = keys[e.key]
  const card = box.value?.querySelector('blockquote')
  if (!d || !card) return
  e.preventDefault()
  shift(d * ((row.value ? card.offsetWidth : card.offsetHeight) + 20))
  paint()
}

function layout() {
  row.value = narrow.matches
  count.value = row.value ? 1 : columns()
}

let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null

/* Las medidas cambian con el ancho, las fuentes, las fotos y los datos. */
function observe() {
  if (!box.value || !ro) return
  ro.disconnect()
  ro.observe(box.value)
  box.value.querySelectorAll('.op-run').forEach((run) => ro!.observe(run))
  measure()
}

watch([lanes, row], observe, { flush: 'post' })

onMounted(() => {
  ro = new ResizeObserver(() => { layout(); measure() })
  observe()
  narrow.addEventListener('change', layout)
  io = new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame)
    if (entries[entries.length - 1]?.isIntersecting) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  })
  io.observe(box.value!)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  io?.disconnect()
  ro?.disconnect()
  narrow.removeEventListener('change', layout)
})
</script>

<template>
  <div
    ref="box" class="op-stream" :class="{ 'op-drag': dragging }" :data-mode="row ? 'row' : 'cols'" :style="{ '--n': count }"
    tabindex="0" role="group" aria-label="Opiniones de alumnos; enfoca para pausar y usa las flechas"
    @pointerenter="onEnter" @pointerleave="onLeave"
    @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @keydown="onKey"
  >
    <div v-for="(lane, c) in lanes" :key="c" class="op-lane" :aria-hidden="c ? 'true' : undefined">
      <div class="op-run">
        <OpinionCard v-for="(review, i) in lane" :key="i" :review="review" />
        <div class="op-dup" aria-hidden="true">
          <OpinionCard v-for="(review, i) in lane" :key="i" :review="review" />
        </div>
      </div>
    </div>
  </div>
</template>
