import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useOfferStore } from '@/modules/landing/stores/useOfferStore'
import { useToastStore } from '@/shared/stores/useToastStore'
import type { OfferFilters, OfferFilterState } from '@/modules/landing/models/offer.model'
import { EMPTY_PRICE_RANGE, priceRangeFor } from '@/modules/landing/utils/price-currency'
import { buildProgramQuery, parseProgramQuery } from '@/modules/landing/utils/program-query'
import { buildFilterChips, buildOfferParams, sortOptions } from '@/modules/landing/utils/program-params'

export { PAGE_SIZE, sortOptions } from '@/modules/landing/utils/program-params'

export function usePrograms() {
  const offerStore  = useOfferStore()
  const toastStore  = useToastStore()
  const route  = useRoute()
  const router = useRouter()

  const sorts = sortOptions.map(o => o.value)
  const defaultSort = 'recent'
  const readUrl = () => parseProgramQuery(route.query, sorts)
  let fromUrl = readUrl()
  /** Última URL ya reflejada en pantalla: distingue lo propio de lo que llega de fuera. */
  let lastQuery = JSON.stringify(buildProgramQuery(fromUrl, defaultSort))
  let loadedSort = fromUrl.sort

  const currentPage = ref(fromUrl.page)
  const drawerOpen  = ref(false)
  const viewMode    = ref<'grid' | 'list'>('grid')

  const sortBy = ref(fromUrl.sort)

  /*
   * Límites reales de precio/duración: arrancan en un placeholder de 1 solo
   * valor (rango vacío) hasta que `ProgramFilters` resuelve el endpoint de
   * filtros y emite `ranges-loaded` con el `duration_range` de las ofertas
   * activas; el precio sale del rango de la moneda por defecto. Ambos se
   * siembran con límites reales — no hay `[0,3000]`/`[1,12]` fijos.
   */
  const filterOptions = ref<OfferFilters | null>(null)

  /** Rango de precio de la moneda en la que trabaja el slider para esas monedas elegidas. */
  function priceBoundsFor(currencyIds: number[]): [number, number] {
    const opts = filterOptions.value
    const range = opts ? priceRangeFor(opts.currencies, currencyIds, opts.defaultCurrencyId) : EMPTY_PRICE_RANGE
    return [range.min, range.max]
  }

  const priceBounds    = computed(() => priceBoundsFor([]))
  /** Límites de lo APLICADO: dependen de la moneda aplicada, no del borrador. */
  const appliedPriceBounds = computed(() => priceBoundsFor(appliedFilters.value.currencies))
  const durationBounds = ref<[number, number]>([1, 1])

  function emptyFilters(): OfferFilterState {
    return {
      types:         [],
      tags:          [],
      teachers:      [],
      currencies:    [],
      priceRange:    [...priceBounds.value],
      durationRange: [...durationBounds.value],
    }
  }

  /*
   * `filters` es lo que edita el panel (v-model de `ProgramFilters`);
   * `appliedFilters`, la copia que se manda al backend cuando el panel emite
   * `apply`. Van separados para que un deslizador en movimiento no busque en
   * cada paso.
   */
  function filtersFromUrl(): OfferFilterState {
    const { types, tags, teachers, currencies } = fromUrl
    return { ...emptyFilters(), types: [...types], tags: [...tags], teachers: [...teachers], currencies: [...currencies] }
  }

  const filters = ref<OfferFilterState>(filtersFromUrl())
  const appliedFilters = ref<OfferFilterState>(filtersFromUrl())

  /*
   * Sidebar (desktop) y drawer (móvil) montan cada uno su `ProgramFilters`, y
   * los dos resuelven el servicio y emiten este evento. La bandera evita que el
   * segundo en responder (drawer abierto después de que el usuario ya movió un
   * slider) le pise el valor elegido — solo siembra una vez.
   */
  let rangesSeeded = false

  function onRangesLoaded(durationRange: [number, number]) {
    durationBounds.value = durationRange

    if (rangesSeeded) return
    rangesSeeded = true
    // Los rangos de la URL recién se pueden aplicar ahora que hay límites.
    if (seedRanges()) loadPrograms()
  }

  /** Deja los rangos en sus límites, angostados por la URL; dice si la URL traía alguno. */
  function seedRanges(): boolean {
    const clamp = (value: number | undefined, fallback: number, [low, high]: [number, number]) =>
      value === undefined ? fallback : Math.min(Math.max(value, low), high)
    const price = priceBoundsFor(appliedFilters.value.currencies)
    const duration = durationBounds.value
    const { priceMin, priceMax, durationMin, durationMax } = fromUrl

    for (const target of [filters.value, appliedFilters.value]) {
      target.priceRange = [clamp(priceMin, price[0], price), clamp(priceMax, price[1], price)]
      target.durationRange = [clamp(durationMin, duration[0], duration), clamp(durationMax, duration[1], duration)]
    }
    return [priceMin, priceMax, durationMin, durationMax].some(value => value !== undefined)
  }

  /** Lo aplicado, reflejado en la URL (sin sumar entradas al historial). */
  function syncUrl() {
    const f = appliedFilters.value
    const [priceLow, priceHigh] = appliedPriceBounds.value
    const [durationLow, durationHigh] = durationBounds.value
    // Antes de conocer los límites se conservan los rangos que trajo la URL.
    const ranges = rangesSeeded
      ? {
          priceMin:    f.priceRange[0] > priceLow ? f.priceRange[0] : undefined,
          priceMax:    f.priceRange[1] < priceHigh ? f.priceRange[1] : undefined,
          durationMin: f.durationRange[0] > durationLow ? f.durationRange[0] : undefined,
          durationMax: f.durationRange[1] < durationHigh ? f.durationRange[1] : undefined,
        }
      : fromUrl
    const query = buildProgramQuery({
      ...ranges,
      types: f.types, tags: f.tags, teachers: f.teachers, currencies: f.currencies,
      sort: sortBy.value, page: currentPage.value,
    }, defaultSort)
    lastQuery = JSON.stringify(query)
    router.replace({ query })
  }

  /* La URL cambió desde fuera (enlace "Programas", atrás/adelante): manda ella. */
  watch(() => route.query, () => {
    if (route.name !== 'programs') return
    const next = readUrl()
    const written = buildProgramQuery(next, defaultSort)
    if (JSON.stringify(written) === lastQuery) return
    lastQuery = JSON.stringify(written)
    fromUrl = next
    currentPage.value = next.page
    sortBy.value = loadedSort = next.sort
    filters.value = filtersFromUrl()
    appliedFilters.value = filtersFromUrl()
    if (rangesSeeded) seedRanges()
    loadPrograms({ keepUrl: true })
  })

  /*
   * Opciones con label legible (sidebar y drawer emiten la misma respuesta del
   * mismo endpoint) — se usan solo para armar el texto de los chips de filtros
   * activos, no para la lógica de filtrado en sí.
   */
  function onOptionsLoaded(options: OfferFilters) {
    filterOptions.value = options
  }

  const activeFilterChips = computed(() => buildFilterChips(filterOptions.value, appliedFilters.value))

  function applyFilters() {
    appliedFilters.value = {
      types:         [...filters.value.types],
      tags:          [...filters.value.tags],
      teachers:      [...filters.value.teachers],
      currencies:    [...filters.value.currencies],
      priceRange:    [...filters.value.priceRange],
      durationRange: [...filters.value.durationRange],
    }
    currentPage.value = 1
    loadPrograms()
  }

  /** Quita un único valor del borrador Y de lo aplicado, y vuelve a buscar. */
  function removeFilterValue<K extends 'types' | 'tags' | 'teachers' | 'currencies'>(key: K, value: OfferFilterState[K][number]) {
    const removeFrom = (list: OfferFilterState[K][number][]) => {
      const index = list.indexOf(value)
      if (index !== -1) list.splice(index, 1)
    }
    removeFrom(filters.value[key])
    removeFrom(appliedFilters.value[key])
    if (key === 'currencies') {
      // Cambia la moneda del slider: el rango elegido ya no aplica.
      const bounds = priceBoundsFor(appliedFilters.value.currencies)
      filters.value.priceRange = [...bounds]
      appliedFilters.value.priceRange = [...bounds]
    }
    currentPage.value = 1
    loadPrograms()
  }

  /** "Limpiar todo" de la barra de chips: resetea y aplica de una. */
  function clearAllFilters() {
    // Sin límites cargados todavía, los rangos de la URL tampoco deben volver.
    fromUrl = { ...fromUrl, priceMin: undefined, priceMax: undefined, durationMin: undefined, durationMax: undefined }
    filters.value = emptyFilters()
    appliedFilters.value = emptyFilters()
    currentPage.value = 1
    loadPrograms()
  }

  const programs   = computed(() => offerStore.data?.offers    ?? [])
  const totalCount = computed(() => offerStore.data?.meta?.total ?? programs.value.length)
  const totalPages = computed(() => offerStore.data?.meta?.pageCount  ?? 1)

  /** Cuenta sobre lo APLICADO (lo que realmente filtra), no sobre el borrador. */
  const activeFilterCount = computed(() => {
    const f = appliedFilters.value
    let n = 0
    if (f.types.length)      n++
    if (f.tags.length)       n++
    if (f.teachers.length)   n++
    if (f.currencies.length) n++
    if (f.priceRange[0] > appliedPriceBounds.value[0] || f.priceRange[1] < appliedPriceBounds.value[1]) n++
    if (f.durationRange[0] > durationBounds.value[0] || f.durationRange[1] < durationBounds.value[1]) n++
    return n
  })

  const pageNumbers = computed(() => {
    const total = totalPages.value
    const cur   = currentPage.value
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
    const pages: (number | string)[] = [1]
    if (cur > 3) pages.push('...')
    for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i)
    if (cur < total - 2) pages.push('...')
    pages.push(total)
    return pages
  })

  function loadPrograms({ keepUrl = false } = {}) {
    if (!keepUrl) syncUrl()
    offerStore.fetch(buildOfferParams({
      filters: appliedFilters.value,
      options: filterOptions.value,
      priceBounds: appliedPriceBounds.value,
      durationBounds: durationBounds.value,
      page: currentPage.value,
      sort: sortBy.value,
    }))
  }

  function onPageChange(page: number) {
    if (page < 1 || page > totalPages.value) return
    currentPage.value = page
    loadPrograms()
  }

  watch(() => offerStore.error, (err) => { if (err) toastStore.showToastError({ detail: err }) })
  watch(sortBy, (sort) => {
    if (sort === loadedSort) return
    loadedSort = sort
    currentPage.value = 1
    loadPrograms()
  })

  onMounted(() => loadPrograms())

  return {
    offerStore, currentPage, drawerOpen, viewMode, sortBy,
    filters, appliedFilters, onRangesLoaded, onOptionsLoaded,
    activeFilterChips, activeFilterCount, applyFilters, removeFilterValue, clearAllFilters,
    programs, totalCount, totalPages, pageNumbers, onPageChange, loadPrograms,
  }
}
