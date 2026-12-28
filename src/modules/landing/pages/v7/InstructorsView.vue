<script setup lang="ts">
import { computed, ref } from 'vue'
import ClosingSection from '../../components/home/ClosingSection.vue'
import InstructorsArt from '../../components/v7/instructors/InstructorsArt.vue'
import InstructorWideCard from '../../components/v7/instructors/InstructorWideCard.vue'
import PageEmpty from '../../components/v7/page/PageEmpty.vue'
import PageHead from '../../components/v7/page/PageHead.vue'
import PagePagination from '../../components/v7/page/PagePagination.vue'
import PageSheet from '../../components/v7/page/PageSheet.vue'
import PageShell from '../../components/v7/page/PageShell.vue'
import { useCardMotion } from '../../composables/v7/useCardMotion'
import { INSTRUCTORS_PER_PAGE, useInstructorsDirectory } from '../../composables/v7/useInstructorsDirectory'
import '../../components/home/mentors.css'
import '../../components/v7/instructors/instructors.css'

/** Con más especialidades que estas aparece su buscador. */
const LONG_LIST = 8

const {
  query, search, teachers, stats, specialties, total, totalPages, loading, failed, ready, load,
  setSpecialty, setPage, clearSearch, clearAll,
} = useInstructorsDirectory()

const sheet = ref(false)
const find = ref('')
const main = ref<HTMLElement | null>(null)
const grid = ref<HTMLElement | null>(null)
const searchInput = ref<HTMLInputElement | null>(null)

const first = computed(() => loading.value && !ready.value)
const filtered = computed(() => !!(query.value.search || query.value.specialty))
/** No hay docentes publicados (distinto de no hallar ninguno con el filtro). */
const none = computed(() => ready.value && !loading.value && (stats.value ? !stats.value.teachers : !total.value && !filtered.value))
const solo = computed(() => none.value || failed.value)

/** Con una sola especialidad (o ninguna) no hay nada que filtrar. */
const options = computed(() => (specialties.value.length > 1 ? specialties.value : []))
const long = computed(() => options.value.length > LONG_LIST)
const needle = computed(() => (long.value ? find.value.trim().toLowerCase() : ''))
const shownOptions = computed(() => options.value.filter((s) => s.toLowerCase().includes(needle.value)))

const chips = computed(() => [
  query.value.specialty && { key: 'specialty', label: query.value.specialty },
  query.value.search && { key: 'search', label: `«${query.value.search}»` },
].filter((c): c is { key: string; label: string } => !!c))

const detail = computed(() => [
  query.value.specialty && `en ${query.value.specialty}`,
  query.value.search && `con «${query.value.search}» en el nombre`,
].filter(Boolean).join(', ') || 'con su especialidad y experiencia')

/* En pantallas anchas el foco vuelve al buscador; en móvil lo atrapa el botón. */
function focusFilters() {
  if (window.matchMedia('(min-width: 901px)').matches) searchInput.value?.focus({ preventScroll: true })
  else main.value?.querySelector<HTMLElement>('.pg-open')?.focus({ preventScroll: true })
}

function removeChip(key: string) {
  void (key === 'search' ? clearSearch() : setSpecialty(''))
  focusFilters()
}

function clear() {
  find.value = ''
  void clearAll()
  focusFilters()
}

function changePage(page: number) {
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  void setPage(page)
  main.value?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' })
}

const { tilt, rest } = useCardMotion(grid, teachers, () => query.value.page)
</script>

<template>
  <PageShell class="in-page">
    <PageHead
      :title="['¿Quién', 'te va a', 'enseñar']" mark="?"
      lead="Mira su especialidad y sus años de experiencia antes de inscribirte. Busca por nombre o elige lo que quieres aprender."
    >
      <template v-if="first || (!failed && (stats?.teachers || stats?.specialties || stats?.avgYears))" #art>
        <InstructorsArt :stats="stats" :loading="first" />
      </template>
    </PageHead>

    <div ref="main" class="wrap pg-main in-main" :class="{ solo }">
      <PageSheet
        v-if="!solo" v-model:open="sheet" title="Filtros" :clearable="filtered && !first"
        :done-label="`Ver ${total} ${total === 1 ? 'docente' : 'docentes'}`" @clear="clear"
      >
        <div class="in-box">
          <label class="in-search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M16 16l5 5" /></svg>
            <span class="vh">Buscar docente por nombre</span>
            <input ref="searchInput" v-model="search" type="search" maxlength="100" autocomplete="off" placeholder="Busca por nombre">
          </label>
        </div>
        <details v-if="first || options.length" class="pg-group" open>
          <summary>Especialidad</summary>
          <div>
            <input v-if="long && !first" v-model="find" class="in-find" type="search" placeholder="Busca una especialidad" aria-label="Busca una especialidad">
            <div class="in-more">
              <div class="pills pg-set in-esp" role="radiogroup" aria-label="Especialidad">
                <template v-if="first">
                  <i v-for="w in [90, 70, 85, 60, 80, 75]" :key="w" class="in-skc" :style="{ width: `${w}%` }" />
                </template>
                <template v-else>
                  <label v-if="!needle" class="pg-opt" title="Todas">
                    <input type="radio" name="specialty" value="" :checked="!query.specialty" @change="setSpecialty('')">
                    <i class="in-radio" /><span>Todas</span>
                  </label>
                  <label v-for="s in shownOptions" :key="s" class="pg-opt" :title="s">
                    <input type="radio" name="specialty" :value="s" :checked="query.specialty === s" @change="setSpecialty(s)">
                    <i class="in-radio" /><span>{{ s }}</span>
                  </label>
                  <p v-if="needle && !shownOptions.length" class="in-nada">No hay especialidades con ese texto.</p>
                </template>
              </div>
            </div>
          </div>
        </details>
      </PageSheet>

      <div>
        <div v-if="!solo" class="pg-bar">
          <button type="button" class="pg-ctl pg-open" :aria-expanded="sheet" @click="sheet = true">Filtros</button>
          <p class="pg-count" role="status">
            <template v-if="first">
              <span class="pg-tile build" aria-hidden="true">
                <svg viewBox="0 0 48 48"><path pathLength="1" d="M8 31l16 9 16-9" /><path pathLength="1" d="M8 24l16 9 16-9" /><path pathLength="1" d="M24 8l16 9-16 9-16-9z" /></svg>
              </span>
              <span><b>Reuniendo al equipo</b><small>Nombres, especialidades y experiencia</small></span>
            </template>
            <template v-else>
              <span :key="total" class="pg-tile">{{ total }}</span>
              <span><b>{{ total === 1 ? 'docente' : 'docentes' }}</b><small>{{ detail }}</small></span>
            </template>
          </p>
        </div>
        <div v-if="!solo && !first" class="pg-chips">
          <button v-for="c in chips" :key="c.key" type="button" :aria-label="`Quitar filtro ${c.label}`" @click="removeChip(c.key)">
            {{ c.label }} ×
          </button>
        </div>

        <div class="mentors">
          <div
            ref="grid" class="in-grid" :class="{ 'in-busy': loading && !first }" :aria-busy="loading"
            @pointermove="tilt" @pointerout="rest"
          >
            <div v-if="first" class="gallery in-cards">
              <article v-for="n in Math.min(6, INSTRUCTORS_PER_PAGE)" :key="n" class="on" aria-hidden="true">
                <div class="media" />
                <div class="info">
                  <i class="hv-sk" style="height: 1.8rem; width: 45%" />
                  <div class="mentors-sk-lines"><i class="hv-sk" style="height: 2rem; width: 80%" /><i class="hv-sk" style="height: 1rem" /></div>
                  <i class="hv-sk mentors-sk-pill" />
                </div>
              </article>
            </div>
            <PageEmpty
              v-else-if="failed" kind="error" title="No pudimos cargar a los docentes"
              text="Revisa tu conexión y vuelve a intentarlo." :actions="[{ label: 'Reintentar' }]" @action="load"
            >
              <template #art>
                <svg viewBox="0 0 240 150" aria-hidden="true">
                  <path class="ground" d="M10 138h220" />
                  <path class="ghost-line" d="M75 90c0-30 20-50 45-50s45 20 45 50" />
                  <path class="ghost-line" d="M62 90h116v14H62z" />
                  <path class="thin" d="M82 138l12-34M158 138l-12-34" />
                </svg>
              </template>
            </PageEmpty>
            <PageEmpty
              v-else-if="none" title="Estamos armando el equipo"
              text="Todavía no hay docentes publicados. Mientras tanto puedes ver los programas."
              :actions="[{ label: 'Ver programas', to: '/programs' }]"
            >
              <template #art>
                <svg viewBox="0 0 240 150" aria-hidden="true">
                  <path class="ground" d="M10 138h220" />
                  <path class="ghost-line" d="M75 90c0-30 20-50 45-50s45 20 45 50" />
                  <path class="ghost-line" d="M62 90h116v14H62z" />
                  <path class="thin" d="M82 138l12-34M158 138l-12-34" />
                </svg>
              </template>
            </PageEmpty>
            <PageEmpty
              v-else-if="!teachers.length && !loading" kind="nomatch" title="Ningún docente coincide"
              text="Prueba con otro nombre o con otra especialidad." :actions="[{ label: 'Quitar filtros' }]" @action="clear"
            >
              <template #art>
                <svg viewBox="0 0 240 150" aria-hidden="true">
                  <path class="ground" d="M10 138h220" />
                  <path class="ghost-line" d="M75 90c0-30 20-50 45-50s45 20 45 50" />
                  <path class="ghost-line" d="M62 90h116v14H62z" />
                  <path class="thin" d="M82 138l12-34M158 138l-12-34" />
                </svg>
              </template>
            </PageEmpty>
            <div v-else class="gallery in-cards">
              <InstructorWideCard
                v-for="(t, i) in teachers" :key="t.public_id" :teacher="t"
                :index="(query.page - 1) * INSTRUCTORS_PER_PAGE + i"
              />
            </div>
          </div>
        </div>
        <PagePagination v-if="ready && !loading" :page="query.page" :total-pages="totalPages" @change="changePage" />
      </div>
    </div>

    <ClosingSection
      compact title="Ya conoces a quién enseña."
      text="Ahora mira qué programa dicta cada uno y cuándo empieza."
      :primary="{ label: 'Ver programas', to: '/programs' }"
    />
  </PageShell>
</template>
