<script setup lang="ts">
/** Ficha de una línea de carrera: visor del curso activo, maqueta por pisos e índice de cursos. */
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'
import HomePicture from './HomePicture.vue'
import LineasArt from './LineasArt.vue'
import type { Offer } from '../../models/offer.model'

const props = defineProps<{ offer: Offer }>()

const courses = computed(() => props.offer.courses ?? [])
const n = computed(() => courses.value.length)
const meta = computed(() =>
  [props.offer.status_label, props.offer.duration_label, n.value > 1 && `${n.value} cursos`].filter(Boolean),
)

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** Hasta aquí el índice muestra nombres; con más, un tablero con los números. */
const maxNames = window.matchMedia('(max-width: 52rem)').matches ? 4 : 8

const current = ref(0)
const i = computed(() => Math.min(current.value, Math.max(0, n.value - 1)))
const manual = ref(reduce)
const live = ref(false)
const showNames = ref(false)
const hovered = ref<number | null>(null)
const peek = computed(() => hovered.value ?? i.value)
const badPhotos = ref(new Set<string>())

const show = (k: number) => { current.value = Math.max(0, Math.min(n.value - 1, k)) }
/** Quien elige un curso toma el mando: el avance automático ya no vuelve. */
const pick = (k: number) => { manual.value = true; hovered.value = null; show(k) }

function onTimeEnd(e: AnimationEvent) {
  if (e.animationName === 'hv-lineas-time') current.value = (i.value + 1) % n.value
}

/* Maqueta: una losa por curso. Las cursadas en naranja, la actual sale de la torre. */
const tower = computed(() => {
  const s = Math.min(22, 230 / n.value)
  const height = 34 + n.value * s + 26
  const t = s * 0.68
  return {
    box: `0 0 112 ${height.toFixed(1)}`,
    side: `M10 0v${t}l40 20 40-20V0L50 20z`,
    slabs: courses.value.map((_, k) => `translate(0 ${(height - 24 - (k + 1) * s).toFixed(1)})`),
  }
})

const list = useTemplateRef<HTMLElement>('list')

function onKey(e: KeyboardEvent) {
  const to = { ArrowLeft: i.value - 1, ArrowUp: i.value - 1, ArrowRight: i.value + 1, ArrowDown: i.value + 1, Home: 0, End: n.value - 1 }[e.key]
  if (to === undefined) return
  e.preventDefault()
  pick(to)
  list.value?.querySelectorAll('button')[i.value]?.focus()
}

/* Deslizar el dedo sobre la imagen cambia de curso. */
let startX: number | null = null
const onDown = (e: PointerEvent) => { startX = e.pointerType === 'mouse' ? null : e.clientX }
function onUp(e: PointerEvent) {
  if (startX !== null && Math.abs(e.clientX - startX) > 40) pick(i.value + (e.clientX < startX ? 1 : -1))
  startX = null
}

const card = useTemplateRef<HTMLElement>('card')
let io: IntersectionObserver | null = null
onMounted(() => {
  io = new IntersectionObserver(([entry]) => { live.value = !!entry?.isIntersecting }, { threshold: 0.35 })
  if (card.value) io.observe(card.value)
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <article ref="card" class="lineas rv" :data-live="live || undefined" :data-manual="manual || undefined">
    <header class="lineas-head">
      <div v-if="offer.image_url" class="lineas-cover"><HomePicture :src="offer.image_url" :alt="offer.image_alt" /></div>
      <div>
        <h3>{{ offer.name }}</h3>
        <p><span v-for="(x, k) in meta" :key="k">{{ x }}</span></p>
      </div>
      <b v-if="offer.price" class="lineas-price">{{ offer.price }}</b>
      <RouterLink class="btn solid" :to="offer.href">Quiero esta ruta</RouterLink>
    </header>

    <div v-if="n" class="lineas-body">
      <div class="lineas-stage">
        <div v-if="n > 1" class="lineas-bar">
          <p class="lineas-count">Curso <b>{{ i + 1 }}</b> de {{ n }}</p>
          <button type="button" aria-label="Curso anterior" :disabled="!i" @click="pick(i - 1)">←</button>
          <button type="button" aria-label="Curso siguiente" :disabled="i === n - 1" @click="pick(i + 1)">→</button>
          <!-- La clave reinicia la cuenta en cada curso. -->
          <i :key="i" class="lineas-time" aria-hidden="true" @animationend="onTimeEnd" />
        </div>

        <div class="lineas-view">
          <svg v-if="n > 1" class="lineas-stack" :viewBox="tower.box" aria-hidden="true">
            <g v-for="(at, k) in tower.slabs" :key="k" :class="{ on: k === i, done: k <= i }" :transform="at" @click="pick(k)">
              <g><path class="side" :d="tower.side" /><path class="face" d="M10 0l40-20L90 0 50 20z" /></g>
            </g>
          </svg>
          <div class="lineas-scene" @pointerdown="onDown" @pointerup="onUp">
            <figure v-for="(c, k) in courses" :key="k" class="lineas-sheet" :class="{ on: k === i }">
              <LineasArt :i="k" />
              <HomePicture :src="c.image_url" :alt="c.image_alt || c.name" />
            </figure>
          </div>
        </div>

        <div class="lineas-info" :aria-live="manual ? 'polite' : undefined">
          <div v-for="(c, k) in courses" :key="k" class="lineas-more" :class="{ on: k === i }">
            <h4>{{ c.name }}</h4>
            <p v-if="c.description">{{ c.description }}</p>
            <p v-if="c.teacher" class="lineas-teacher">
              <img
                v-if="c.teacher_detail?.photo_url && !badPhotos.has(c.teacher_detail.photo_url)"
                :src="c.teacher_detail.photo_url" alt="" loading="lazy"
                @error="badPhotos.add(c.teacher_detail!.photo_url!)"
              >
              <span>{{ c.teacher }}</span>
            </p>
            <ul v-if="c.tags?.length"><li v-for="tag in c.tags" :key="tag">{{ tag }}</li></ul>
          </div>
        </div>
      </div>

      <nav v-if="n > 1" class="lineas-index" :aria-label="`Cursos de ${offer.name}`" @keydown="onKey">
        <p>Los {{ n }} cursos de la ruta</p>
        <ol ref="list" class="lineas-list" :data-mode="n > maxNames && !showNames ? 'grid' : 'names'">
          <li v-for="(c, k) in courses" :key="k" :class="{ on: k === i, done: k <= i }">
            <button
              type="button" :title="c.name" :aria-current="k === i ? 'step' : undefined"
              @click="pick(k)" @pointerenter="hovered = k" @focus="hovered = k" @pointerleave="hovered = null" @blur="hovered = null"
            ><em>{{ k + 1 }}</em><b>{{ c.name }}</b></button>
          </li>
        </ol>
        <template v-if="n > maxNames">
          <p class="lineas-peek" aria-hidden="true" :hidden="showNames"><small>{{ peek + 1 }}</small>{{ courses[peek]?.name }}</p>
          <button type="button" class="lineas-all" :aria-expanded="showNames" @click="showNames = !showNames">
            {{ showNames ? 'Ver solo los números' : 'Ver los nombres' }}
          </button>
        </template>
      </nav>
    </div>
  </article>
</template>
