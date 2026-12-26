<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import ProgramDeckCard from './ProgramDeckCard.vue'
import { useProgramDeck } from './useProgramDeck'
import { useLandingScroller } from '../../composables/useLandingScroller'
import type { Offer } from '../../models/offer.model'
import './programs.css'

const props = defineProps<{ offers: Offer[]; loading: boolean }>()

const TYPES = [
  { key: 'course', label: 'Cursos' },
  { key: 'learning_path', label: 'Líneas de carrera' },
]
const tabs = computed(() => [
  { key: 'all', label: 'Todos', count: props.offers.length },
  ...TYPES.map((t) => ({ ...t, count: props.offers.filter((o) => o.type === t.key).length })),
].filter((t) => t.count))
const filter = ref('all')

const section = ref<HTMLElement | null>(null)
const deck = ref<HTMLElement | null>(null)
const {
  nav, grid, dragging, slots, bar,
  update, step, toggleOpen, refilter, onScroll, onPointerDown, onClickCapture, onKeydown,
} = useProgramDeck(section, deck, useLandingScroller())

function select(key: string) {
  filter.value = key
  refilter()
}

watch(() => props.offers, () => {
  if (!tabs.value.some((t) => t.key === filter.value)) filter.value = 'all'
  update()
}, { flush: 'post' })
</script>

<template>
  <section
    v-if="loading"
    key="loading"
    id="programas"
    class="stack wrap sk"
    aria-busy="true"
    aria-label="Cargando los programas"
  >
    <div class="head" inert>
      <div>
        <h2>¿Qué vas a construir primero?</h2>
        <p class="lead">Cursos y líneas de carrera con respaldo de Autodesk. Elige el tuyo y separa tu cupo antes del cierre de matrícula.</p>
      </div>
      <div class="prog-tools">
        <div class="tabs ftabs"><button type="button">Todos</button><button type="button">Cursos</button><button type="button">Líneas de carrera</button></div>
        <span class="prog-all">Explorar todo el catálogo<span aria-hidden="true">→</span></span>
      </div>
    </div>
    <div class="prog-car" inert>
      <div class="prog-nav"><button type="button">←</button></div>
      <div class="prog-deck"><ProgramDeckCard v-for="i in 4" :key="i" :index="i - 1" /></div>
    </div>
  </section>

  <section
    v-else-if="offers.length"
    key="ready"
    id="programas"
    ref="section"
    class="stack wrap"
    :class="{ 'prog-open': grid }"
  >
    <div class="head rv">
      <div>
        <h2>¿Qué vas a construir primero?</h2>
        <p class="lead">Cursos y líneas de carrera con respaldo de Autodesk. Elige el tuyo y separa tu cupo antes del cierre de matrícula.</p>
      </div>
      <div class="prog-tools">
        <div v-if="tabs.length > 2" class="tabs ftabs">
          <button v-for="t in tabs" :key="t.key" type="button" :aria-pressed="filter === t.key" @click="select(t.key)">
            {{ t.label }} <sup>{{ t.count }}</sup>
          </button>
        </div>
        <RouterLink class="prog-all" to="/programs">Explorar todo el catálogo<span aria-hidden="true">→</span></RouterLink>
      </div>
    </div>

    <div class="prog-car">
      <div class="prog-nav" :hidden="nav.fits" :style="{ '--size': nav.size, '--pos': nav.pos }">
        <p class="prog-count" aria-live="polite">{{ nav.count }}</p>
        <span
          class="prog-bar"
          aria-hidden="true"
          @pointerdown="bar.down"
          @pointermove="bar.move"
          @pointerup="bar.up"
          @pointercancel="bar.up"
        ><i /></span>
        <button type="button" class="prog-prev" aria-label="Programas anteriores" aria-controls="prog-deck" :aria-disabled="nav.start" @click="step(-1)">←</button>
        <button type="button" class="prog-next" aria-label="Programas siguientes" aria-controls="prog-deck" :aria-disabled="nav.end" @click="step(1)">→</button>
        <button type="button" class="prog-more" :aria-expanded="grid" aria-controls="prog-deck" @click="toggleOpen">
          {{ grid ? 'Ver menos' : `Ver los ${nav.total}` }}
        </button>
      </div>
      <div
        id="prog-deck"
        ref="deck"
        class="prog-deck"
        :class="{ 'prog-drag': dragging }"
        role="group"
        aria-roledescription="carrusel"
        aria-label="Programas"
        :tabindex="nav.fits || grid ? undefined : 0"
        @scroll.passive="onScroll"
        @pointerdown="onPointerDown"
        @click.capture="onClickCapture"
        @dragstart.prevent
        @keydown="onKeydown"
      >
        <i v-for="(box, i) in slots" :key="`slot-${i}`" class="prog-slot" :style="box" aria-hidden="true" />
        <ProgramDeckCard
          v-for="(offer, i) in offers"
          :key="offer.id"
          :offer="offer"
          :index="i"
          :hidden="filter !== 'all' && offer.type !== filter"
        />
      </div>
    </div>
  </section>
</template>
