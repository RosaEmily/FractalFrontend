<script setup lang="ts">
/** Catálogo de programas (rediseño v7). La versión anterior sigue en `pages/ProgramsView.vue`. */
import { computed, nextTick, ref, watch } from 'vue'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import PageShell from '../../components/v7/page/PageShell.vue'
import PageHead from '../../components/v7/page/PageHead.vue'
import PageEmpty from '../../components/v7/page/PageEmpty.vue'
import CountTile from '../../components/v7/page/CountTile.vue'
import PageSheet from '../../components/v7/page/PageSheet.vue'
import PageSkeleton from '../../components/v7/page/PageSkeleton.vue'
import PagePagination from '../../components/v7/page/PagePagination.vue'
import ProgramsHeroArt from '../../components/v7/programs/ProgramsHeroArt.vue'
import CatalogFilters from '../../components/v7/programs/CatalogFilters.vue'
import SortMenu from '../../components/v7/programs/SortMenu.vue'
import ProgramDeckCard from '../../components/home/ProgramDeckCard.vue'
import ClosingSection from '../../components/home/ClosingSection.vue'
import '../../components/home/programs.css'
import '../../components/v7/programs/catalog.css'
import { useProgramCatalogPage } from '../../composables/v7/useProgramCatalogPage'
import { CATALOG_PAGE_SIZE, clearedCatalog, type CatalogChip, type CatalogState } from '../../utils/program-catalog'

const {
  state, update, options, optionsLoading, loaded, busy, failed, offers, total, totalPages, chips, retry,
} = useProgramCatalogPage()

useServiceReload(() => (failed.value ? retry() : undefined))

const open = ref(false)
const main = ref<HTMLElement | null>(null)
const tile = ref<HTMLElement | null>(null)

/** Catálogo sin programas (no por los filtros): no se ofrece nada que no exista. */
const empty = computed(() => loaded.value && !busy.value && !failed.value && !total.value && !chips.value.length)
const solo = computed(() => empty.value || (!optionsLoading.value && !options.value))

const note = computed(() => {
  const n = chips.value.length
  if (totalPages.value > 1) {
    const from = (state.value.page - 1) * CATALOG_PAGE_SIZE
    return `Viendo del ${from + 1} al ${from + offers.value.length}`
  }
  if (n) return n === 1 ? 'Según tu filtro' : `Según tus ${n} filtros`
  return total.value ? 'Todos a la vista' : 'Prueba con otros filtros'
})
const done = computed(() => (total.value === 1 ? 'Ver 1 resultado' : `Ver ${total.value} resultados`))

watch(total, async (now, before) => {
  if (!before || now === before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  await nextTick()
  tile.value?.querySelector('.pg-tile')?.animate?.([{ scale: 0.6, rotate: '-10deg' }, {}], { duration: 450, easing: 'cubic-bezier(.22,.8,.3,1)' })
})

const change = (next: CatalogState, replace?: boolean) => update(next, replace)
const clear = () => update(clearedCatalog(state.value))

/** El chip pulsado desaparece: el foco pasa al siguiente o al botón de filtros. */
async function removeChip(chip: CatalogChip, index: number) {
  update(chip.next)
  await new Promise((resolve) => setTimeout(resolve, 50))
  const left = main.value?.querySelectorAll<HTMLElement>('.pg-chips button')
  const target = left?.[Math.min(index, left.length - 1)] ?? main.value?.querySelector<HTMLElement>('.pg-sort summary')
  target?.focus({ preventScroll: true })
}

function goTo(page: number) {
  update({ ...state.value, page })
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  main.value?.scrollIntoView?.({ behavior: still ? 'auto' : 'smooth' })
}
</script>

<template>
  <PageShell class="pp">
    <PageHead
      :title="['¿Otro año', 'viendo cómo', 'otros modelan?']"
      lead="Este año modelas tú. Filtra tu horario, ordena por precio y elige en qué especializarte."
    >
      <template #art><ProgramsHeroArt /></template>
    </PageHead>

    <div ref="main" class="wrap pg-main" :class="{ solo }" :aria-busy="busy">
      <h2 class="vh">Programas disponibles</h2>
      <PageSheet
        v-if="!solo" v-model:open="open" title="Filtros" :clearable="!!chips.length" :done-label="done" @clear="clear"
      >
        <PageSkeleton v-if="optionsLoading" variant="filters" :count="5" />
        <CatalogFilters v-else-if="options" :options="options" :state="state" @change="change" />
      </PageSheet>

      <div>
        <PageEmpty
          v-if="empty" title="Estamos preparando las próximas fechas"
          text="Por ahora no hay programas publicados. Vuelve en unos días o escríbenos si quieres preguntar por un curso."
          :actions="[{ label: 'Escríbenos', to: '/contact' }]"
        />
        <template v-else>
          <div class="pg-bar">
            <button
              v-if="!solo" type="button" class="pg-ctl pg-open" aria-haspopup="dialog" :aria-expanded="open" @click="open = true"
            >
              Filtros<template v-if="chips.length"> ({{ chips.length }})</template>
            </button>
            <div ref="tile" class="pp-count">
              <CountTile v-if="!loaded" loading label="Preparando tu catálogo" detail="Fechas, cupos y precios al día" />
              <CountTile v-else-if="!failed" :count="total" :label="`${total === 1 ? 'programa' : 'programas'} para ti`" :detail="note" />
            </div>
            <SortMenu :value="state.sort" @change="update({ ...state, sort: $event, page: 1 })" />
            <div class="pg-view">
              <button type="button" aria-label="Cuadrícula" :aria-pressed="state.view === 'grid'" @click="update({ ...state, view: 'grid' }, true)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></svg>
              </button>
              <button type="button" aria-label="Lista" :aria-pressed="state.view === 'list'" @click="update({ ...state, view: 'list' }, true)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v2H4zM4 11h16v2H4zM4 17h16v2H4z" /></svg>
              </button>
            </div>
          </div>

          <div class="pg-chips">
            <button v-for="(chip, i) in chips" :key="chip.id" type="button" :aria-label="`Quitar ${chip.label}`" @click="removeChip(chip, i)">
              {{ chip.label }} ✕
            </button>
          </div>

          <div class="pg-results">
            <PageEmpty
              v-if="failed" kind="error" title="No pudimos cargar los programas"
              text="Revisa tu conexión e inténtalo de nuevo." :actions="[{ label: 'Reintentar', key: 'retry' }]" @action="retry"
            />
            <div v-else-if="!loaded || (busy && !offers.length)" class="pp-loading" :class="state.view">
              <PageSkeleton variant="cards" :count="CATALOG_PAGE_SIZE" />
            </div>
            <PageEmpty
              v-else-if="!offers.length && !busy" kind="nomatch" title="Ningún programa cumple todo eso"
              text="Quita algún filtro y vuelven a aparecer." :actions="[{ label: 'Quitar filtros', key: 'clear' }]" @action="clear"
            />
            <TransitionGroup v-else tag="div" name="pp" class="pg-grid" :class="{ list: state.view === 'list', stale: busy }">
              <div v-for="(offer, i) in offers" :key="offer.id" class="pp-cell" :style="{ '--n': i % 4 }">
                <ProgramDeckCard :offer="offer" :index="i" catalog />
              </div>
            </TransitionGroup>
          </div>

          <PagePagination v-if="!failed && loaded" :page="state.page" :total-pages="totalPages" @change="goTo" />
        </template>
      </div>
    </div>

    <ClosingSection
      compact title="¿No sabes cuál elegir?"
      text="Cuéntanos en qué trabajas y qué días tienes libres. Un asesor te dice por dónde empezar."
    />
  </PageShell>
</template>
