<script setup lang="ts">
/**
 * Filas que corren solas y se pueden arrastrar. Abierto: en escritorio
 * columnas que suben y bajan; en táctil más filas, para no frenar el scroll.
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Partner } from '../../models/general.model'
import AllyPlate from './AllyPlate.vue'

const props = defineProps<{ partners: Partner[]; open: boolean }>()

const view = ref<HTMLElement | null>(null)
const cols = ref(false)
const dragging = ref(false)
/** Cada carril repite su tanda `times` veces para que la vuelta no se note. */
const lanes = ref<{ set: Partner[]; times: number }[]>([])

let motion: { pos: number; len: number; dir: number }[] = []
let runs: HTMLElement[] = []
let drag: { p: number; t: number } | null = null
let fling = 0
let last = 0
let raf = 0
let seen = false
let hover = false as boolean
let width = 0
let turn = 0
let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null

function place() {
  motion.forEach((m, i) => {
    const run = runs[i]
    if (!m.len || !run) return
    m.pos = ((m.pos % m.len) - m.len) % m.len
    run.style.transform = cols.value ? `translate3d(0,${m.pos}px,0)` : `translate3d(${m.pos}px,0,0)`
  })
}

async function build() {
  const host = view.value
  if (!host) return
  const mine = ++turn
  const n = props.partners.length
  cols.value = props.open && !window.matchMedia('(max-width:52rem),(pointer:coarse)').matches
  const count = cols.value ? (host.clientWidth > 1100 ? 6 : 4) : props.open ? Math.min(6, Math.ceil(n / 6)) : n >= 18 ? 3 : 2
  motion = []
  // Con pocos socios no alcanza para repartirlos: cada fila los lleva todos, empezando en otro.
  const shared = n < 12
  lanes.value = Array.from({ length: count }, (_, r) => {
    const start = Math.round((r * n) / count)
    const set = shared ? [...props.partners.slice(start), ...props.partners.slice(0, start)] : props.partners.filter((_, i) => i % count === r)
    return { set, times: 0 }
  })
  await nextTick()
  if (mine !== turn) return
  runs = Array.from(host.children) as HTMLElement[]
  const sizes = runs.map((run) => {
    run.style.transform = ''
    const css = getComputedStyle(run)
    const gap = parseFloat(cols.value ? css.rowGap : css.columnGap) || 0
    const size = cols.value ? run.scrollHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) : run.scrollWidth
    return size > 0 ? size + gap : 0
  })
  const space = cols.value ? host.clientHeight : host.clientWidth
  motion = sizes.map((len, i) => ({ len, pos: 0, dir: i % 2 ? 1 : -1 }))
  lanes.value.forEach((lane, i) => { lane.times = sizes[i] ? Math.ceil(space / sizes[i]) + 1 : 0 })
  await nextTick()
  if (mine === turn) place()
}

function tick(now: number) {
  const dt = Math.min(50, now - (last || now)) / 1000
  last = now
  if (!drag) {
    fling *= Math.exp(-dt * 3)
    const held = hover || !!view.value?.matches(':focus-visible')
    motion.forEach((m) => { m.pos += (held ? 0 : m.dir * (cols.value ? 30 : 38) * dt) + fling * dt })
    place()
  }
  raf = seen ? requestAnimationFrame(tick) : 0
}

function move(distance: number) {
  motion.forEach((m) => { m.pos += distance })
  place()
}

const at = (e: PointerEvent) => (cols.value ? e.clientY : e.clientX)

function onDown(e: PointerEvent) {
  if (e.button) return
  drag = { p: at(e), t: e.timeStamp }
  fling = 0
  view.value?.setPointerCapture(e.pointerId)
  dragging.value = true
}

function onMove(e: PointerEvent) {
  if (!drag) return
  const d = at(e) - drag.p
  const dt = Math.max(8, e.timeStamp - drag.t)
  fling = Math.max(-2500, Math.min(2500, (d / dt) * 1000))
  drag = { p: at(e), t: e.timeStamp }
  move(d)
}

function onUp() {
  drag = null
  dragging.value = false
}

function onKey(e: KeyboardEvent) {
  const d = e.key === (cols.value ? 'ArrowDown' : 'ArrowRight') ? -1 : e.key === (cols.value ? 'ArrowUp' : 'ArrowLeft') ? 1 : 0
  if (!d) return
  e.preventDefault()
  move(d * 220)
}

watch(() => [props.open, props.partners], build)

onMounted(() => {
  const host = view.value!
  width = host.clientWidth
  build()
  io = new IntersectionObserver(([entry]) => {
    seen = !!entry?.isIntersecting
    if (seen && !raf) {
      last = 0
      raf = requestAnimationFrame(tick)
    }
  })
  io.observe(host)
  ro = new ResizeObserver(() => {
    if (!host.clientWidth || host.clientWidth === width) return
    width = host.clientWidth
    build()
  })
  ro.observe(host)
})

onBeforeUnmount(() => {
  turn++
  seen = false
  cancelAnimationFrame(raf)
  io?.disconnect()
  ro?.disconnect()
})
</script>

<template>
  <div
    ref="view"
    class="allies-flow"
    :class="{ 'allies-cols': cols, 'allies-drag': dragging }"
    tabindex="0"
    aria-label="Socios en movimiento. Arrastra o usa las flechas."
    @pointerenter="hover = $event.pointerType === 'mouse'"
    @pointerleave="hover = false"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
    @keydown="onKey"
    @dragstart.prevent
  >
    <ul v-for="(lane, r) in lanes" :key="r" class="allies-wall allies-run">
      <template v-for="t in lane.times + 1" :key="t">
        <AllyPlate v-for="partner in lane.set" :key="partner.id" :partner="partner" :aria-hidden="t > 1 ? 'true' : undefined" eager />
      </template>
    </ul>
  </div>
</template>
