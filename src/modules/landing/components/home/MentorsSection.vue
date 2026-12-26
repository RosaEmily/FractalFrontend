<script setup lang="ts">
/**
 * Galería de docentes que avanza sola, con el tiempo a la vista, y debajo el
 * reparto completo para elegir cualquiera cuando no caben todas las fichas.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { initialsFromParts } from '@/shared/utils/initials'
import MentorCard from './MentorCard.vue'
import MentorPhoto from './MentorPhoto.vue'
import type { Teacher } from '../../models/teacher.model'
import './mentors.css'

const props = defineProps<{ teachers: Teacher[]; loading: boolean }>()

const DWELL = 5000
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const hoverable = window.matchMedia('(hover: hover)').matches
const narrow = window.matchMedia('(max-width: 52rem)')

const n = computed(() => props.teachers.length)
const cur = ref(0)
/** Primera ficha visible y cuántas caben. */
const start = ref(0)
const size = ref(4)
const per = ref(1)
const widths = ref<Record<string, string>>()
const paused = ref(false)
const held = ref(false)
const seconds = ref(DWELL / 1000)
const state = computed(() => (held.value || paused.value ? 'En pausa' : `Cambia en ${seconds.value} s`))

const section = useTemplateRef<HTMLElement>('section')
const box = useTemplateRef<HTMLElement>('box')
const rail = useTemplateRef<HTMLElement>('rail')

let ms = 0
let lock = 0
let seen = false

function progress(value: number) {
  ms = value
  seconds.value = Math.ceil((DWELL - ms) / 1000)
  section.value?.style.setProperty('--p', String(ms / DWELL))
}

/** shift: la ventana de fichas solo se corre con clic, flechas o avance; al pasar el puntero quedaría huyendo. */
function place(shift: boolean) {
  let first = start.value
  if (shift) {
    const edge = size.value > 2 ? 1 : 0
    first = Math.max(Math.min(first, cur.value - edge), cur.value - size.value + 1 + edge)
  }
  start.value = Math.max(0, Math.min(first, n.value - size.value))
  // La fila avanza por páginas: siempre se ven pastillas enteras.
  const chip = rail.value?.children[Math.min(cur.value - (cur.value % per.value), n.value - per.value)] as HTMLElement | undefined
  if (chip) rail.value!.scrollTo({ left: chip.offsetLeft - 3, behavior: reduce ? 'auto' : 'smooth' })
}

function show(i: number, shift = true) {
  if (!n.value) return
  const next = (i + n.value) % n.value
  if (next !== cur.value) { progress(0); lock = Date.now() + 600 }
  cur.value = next
  place(shift)
}

/** Cuántas fichas caben: la abierta tiene ancho fijo y cada cerrada al menos 7rem. Nunca más de cuatro. */
async function fit() {
  const el = box.value
  if (!el) return
  const w = el.clientWidth
  const open = n.value === 2 ? w * 0.56 : Math.min(w * 0.6, Math.max(1040, w * 0.44))
  size.value = Math.max(1, Math.min(n.value, 4, narrow.matches ? 4 : 1 + Math.floor((w - open) / 124)))
  widths.value = { '--open': `${open}px`, '--info': `${Math.min(open * 0.54, 576)}px` }
  // Primero se muestra la fila (si hace falta) para poder medirla.
  await nextTick()
  if (rail.value?.clientWidth) per.value = Math.max(1, Math.min(n.value, Math.floor((rail.value.clientWidth + 2) / 268)))
  await nextTick()
  place(true)
}

function onHover(i: number, e: PointerEvent) {
  if (e.pointerType === 'mouse' && i !== cur.value && Date.now() > lock) show(i, false)
}

async function onKey(e: KeyboardEvent) {
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  const target = e.target as HTMLElement
  if (!d || n.value < 2 || !target.closest('.gallery, .mentors-bar')) return
  e.preventDefault()
  show(cur.value + d)
  await nextTick()
  if (target.closest('.mentors-rail')) rail.value?.querySelectorAll('button')[cur.value]?.focus({ preventScroll: true })
  else if (target.closest('.gallery')) box.value?.querySelectorAll<HTMLElement>('.open')[cur.value]?.focus({ preventScroll: true })
}

/* Deslizar cambia de docente; el clic que llega después no cuenta. */
let drag: [number, number] | null = null
let swiped = false
const onDown = (e: PointerEvent) => { drag = [e.clientX, e.clientY]; swiped = false }
function onUp(e: PointerEvent) {
  if (!drag || n.value < 2) return
  const dx = e.clientX - drag[0]
  const dy = e.clientY - drag[1]
  drag = null
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { swiped = true; show(cur.value + (dx < 0 ? 1 : -1)) }
}
const onOpen = (i: number) => { if (!swiped) show(i) }

function tick() {
  const el = box.value
  if (!el || n.value < 2) return
  // Sobre el propio contador no se detiene: así se ve que al soltar la pausa sigue corriendo.
  const over = hoverable
    && (el.matches(':hover') || !!rail.value?.matches(':hover'))
    && !el.querySelector('.mentors-timer:hover')
  held.value = paused.value || over || !!section.value?.querySelector(':focus-visible:not(.mentors-timer)')
  if (held.value || !seen) return
  progress(ms + 100)
  if (ms >= DWELL) show(cur.value + 1)
}

let timer: ReturnType<typeof setInterval> | undefined
let ro: ResizeObserver | null = null
let io: IntersectionObserver | null = null
const stop = () => { ro?.disconnect(); io?.disconnect() }

// La galería aparece cuando llegan los datos.
watch(box, (el) => {
  stop()
  if (!el) return
  ro = new ResizeObserver(() => { void fit() })
  ro.observe(el)
  io = new IntersectionObserver(([entry]) => { seen = !!entry?.isIntersecting }, { threshold: 0.4 })
  io.observe(el)
})
watch(n, () => {
  if (cur.value >= n.value) show(0)
  void fit()
}, { flush: 'post' })

onMounted(() => { if (!reduce) timer = setInterval(tick, 100) })
onBeforeUnmount(() => { clearInterval(timer); stop() })
</script>

<template>
  <section
    v-if="loading || n" id="instructores" ref="section" class="block mentors"
    :aria-busy="loading || undefined" @keydown="onKey"
  >
    <div class="wrap">
      <div class="head mentors-head rv">
        <h2>Aprende de quien ya está en la obra</h2>
        <p class="lead">Profesionales que diseñan, modelan y coordinan obras BIM en Perú y el extranjero. Te enseñan lo que ejercen.</p>
        <RouterLink class="btn ghost" to="/instructors">Quiero conocerlos</RouterLink>
      </div>

      <template v-if="loading">
        <div class="gallery on-color" aria-label="Cargando los instructores">
          <article v-for="k in 4" :key="k" :class="{ on: k === 1 }" :data-k="(k - 1) % 4">
            <div v-if="k === 1" class="info">
              <i class="hv-sk" style="height: 1.8rem; width: 45%" />
              <div class="mentors-sk-lines"><i class="hv-sk" style="height: 3rem; width: 80%" /><i class="hv-sk" style="height: 1rem" /><i class="hv-sk" style="height: 1rem; width: 65%" /></div>
              <div class="mentors-sk-lines"><i class="hv-sk" style="height: 3.5rem" /><i class="hv-sk mentors-sk-pill" /></div>
            </div>
          </article>
        </div>
        <div class="mentors-bar">
          <ul class="mentors-rail"><li v-for="k in 4" :key="k"><i class="hv-sk mentors-sk-chip" /></li></ul>
        </div>
      </template>

      <template v-else>
        <div ref="box" class="gallery" :style="widths" @pointerdown="onDown" @pointerup="onUp" @dragstart.prevent>
          <MentorCard
            v-for="(t, i) in teachers" :key="t.public_id"
            :teacher="t" :index="i" :total="n" :on="i === cur" :off="i < start || i >= start + size"
            @open="onOpen(i)" @peek="show(i, false)" @hover="onHover(i, $event)"
          >
            <button
              v-if="!reduce && n > 1" type="button" class="mentors-timer" :class="{ 'mentors-stopped': paused }"
              :aria-label="paused ? 'Reanudar el avance automático' : 'Pausar el avance automático'" @click="paused = !paused"
            >
              <span class="mentors-clock" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M9 7v10M15 7v10" /></svg>
                <svg viewBox="0 0 24 24"><path d="M9 6l9 6-9 6z" /></svg>
              </span>
              <span class="mentors-state" aria-hidden="true">{{ state }}</span>
            </button>
          </MentorCard>
        </div>

        <div v-if="n > 1" class="mentors-bar" :hidden="size >= n">
          <div class="mentors-nav">
            <button type="button" aria-label="Docente anterior" @click="show(cur - 1)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
            <button type="button" aria-label="Docente siguiente" @click="show(cur + 1)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
          </div>
          <ul ref="rail" class="mentors-rail" :style="{ '--per': per }">
            <li v-for="(t, i) in teachers" :key="t.public_id">
              <button type="button" :aria-current="i === cur" @click="show(i)">
                <span class="mentors-ring">
                  <span class="mentors-face" :data-k="i % 4">{{ initialsFromParts(t.first_name, t.last_name) }}<MentorPhoto :src="t.photo_url" /></span>
                </span>
                <span><b>{{ t.first_name }} {{ t.last_name }}</b><small>{{ t.specialty }}</small></span>
              </button>
            </li>
          </ul>
        </div>
      </template>
    </div>
  </section>
</template>
