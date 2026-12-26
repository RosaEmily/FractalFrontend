<script setup lang="ts">
/**
 * Cifras: las dos primeras del administrador son las protagonistas (con tres, las tres);
 * el resto va en una fila por páginas.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Kpi } from '../../models/general.model'
import KpiTile from './KpiTile.vue'
import { chunkEven, kpisPerPage } from './kpiArt'
import './kpis.css'

const props = defineProps<{ kpis: Kpi[]; loading: boolean }>()

/** Relleno del esqueleto: solo da forma, va tapado. */
const GHOSTS = [94, 79, 5, 249, 7].map((value, i) => ({
  id: String(i), value, label: 'relleno de la etiqueta de la cifra', suffix: i < 2 ? '%' : '', prefix: i < 2 ? '' : '+',
})) as Kpi[]

// Sin valor no hay cifra.
const items = computed(() => (props.loading ? GHOSTS : props.kpis.filter((k) => String(k.value ?? '').trim() !== '')))
const lead = computed(() => (items.value.length === 3 ? 3 : Math.min(items.value.length, 2)))
const per = ref(kpisPerPage())
const pages = computed(() => chunkEven(items.value.slice(lead.value), per.value))

const rail = ref<HTMLElement | null>(null)
const current = ref(0)
const paged = computed(() => !props.loading && pages.value.length > 1)

const range = computed(() => {
  const page = Math.min(current.value, pages.value.length - 1)
  const before = lead.value + pages.value.slice(0, page).reduce((n, p) => n + p.length, 0)
  return `${before + 1}–${before + (pages.value[page]?.length ?? 0)} de ${items.value.length} cifras`
})

const pageEls = () => Array.from(rail.value?.children ?? []) as HTMLElement[]

function paint() {
  const x = rail.value?.scrollLeft ?? 0
  current.value = pageEls().reduce((best, p, i, all) => (Math.abs(p.offsetLeft - x) < Math.abs(all[best]!.offsetLeft - x) ? i : best), 0)
}

function go(index: number) {
  const list = pageEls()
  const page = list[Math.max(0, Math.min(list.length - 1, index))]
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (page) rail.value?.scrollTo({ left: page.offsetLeft, behavior: still ? 'auto' : 'smooth' })
}

function onKey(event: KeyboardEvent) {
  const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
  if (!step) return
  event.preventDefault()
  go(current.value + step)
}

// Al repartir de nuevo se vuelve a la primera página.
watch(pages, () => {
  if (rail.value) rail.value.scrollLeft = 0
  current.value = 0
}, { flush: 'post' })

function onResize() {
  const next = kpisPerPage()
  if (next === per.value) paint()
  else per.value = next
}

onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))
</script>

<template>
  <section
    v-if="items.length"
    :key="String(loading)"
    class="v4num"
    :class="{ sk: loading }"
    :aria-busy="loading || undefined"
    :aria-label="loading ? 'Cargando las cifras' : undefined"
  >
    <div class="wrap" :inert="loading">
      <h2 class="rv">Los números no mienten</h2>
      <ul class="v4num-top" :data-n="lead">
        <KpiTile v-for="kpi in items.slice(0, lead)" :key="kpi.id" :kpi="kpi" :skeleton="loading" />
      </ul>
      <div
        v-if="pages.length"
        ref="rail"
        class="v4num-rail"
        :tabindex="paged ? 0 : undefined"
        :aria-label="paged ? 'Más cifras' : undefined"
        @scroll.passive="paint"
        @keydown="onKey"
      >
        <ul v-for="(page, p) in pages" :key="p" class="v4num-page">
          <KpiTile v-for="kpi in page" :key="kpi.id" :kpi="kpi" :skeleton="loading" />
        </ul>
      </div>
      <div v-if="paged" class="v4num-nav" :style="{ '--size': 1 / pages.length, '--pos': current }">
        <button type="button" aria-label="Cifras anteriores" :aria-disabled="!current" @click="go(current - 1)">←</button>
        <p aria-live="polite">{{ range }}</p>
        <span class="v4num-bar" aria-hidden="true"><i /></span>
        <button type="button" aria-label="Cifras siguientes" :aria-disabled="current === pages.length - 1" @click="go(current + 1)">→</button>
      </div>
    </div>
  </section>
</template>
