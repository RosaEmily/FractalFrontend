import { ref, computed, watch, onMounted } from 'vue'
import { useOfferStore } from '@/modules/landing/stores/useOfferStore'
import { useToastStore } from '@/shared/stores/useToastStore'
import type { OfferFilters, OfferFilterState } from '@/modules/landing/models/offer.model'
import { EMPTY_PRICE_RANGE, priceRangeFor, resolvePriceCurrency } from '@/modules/landing/utils/price-currency'
import type { OfferQueryParams } from '@/modules/landing/models/offer-query.model'

export const PAGE_SIZE = 9

export const sortOptions = [
  { label: 'Más recientes',           value: 'recent'       },
  { label: 'Precio: menor a mayor',   value: 'price_asc'    },
  { label: 'Precio: mayor a menor',   value: 'price_desc'   },
  { label: 'Duración: menor a mayor', value: 'duration_asc' },
  { label: 'Duración: mayor a menor', value: 'duration_desc'},
]

const sortToOrder: Record<string, string> = {
  recent:        'enrollment_end_date:desc',
  price_asc:     'price:asc',
  price_desc:    'price:desc',
  duration_asc:  'duration_months:asc',
  duration_desc: 'duration_months:desc',
}

interface ActiveFilterChip {
  key: 'types' | 'tags' | 'teachers' | 'currencies'
  value: string | number
  label: string
}

export function usePrograms() {
  const offerStore  = useOfferStore()
  const toastStore  = useToastStore()

  const currentPage = ref(1)
  const drawerOpen  = ref(false)
  const viewMode    = ref<'grid' | 'list'>('grid')

  const sortBy = ref('recent')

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
   * `filters` es el BORRADOR que edita el panel (v-model de `ProgramFilters`).
   * `appliedFilters` es lo que realmente se manda al backend — solo cambia
   * cuando el usuario hace clic en "Aplicar filtros" (evento `apply`), nunca
   * en cada clic de un checkbox. Son dos objetos distintos a propósito: si
   * `filters` disparara la búsqueda por sí solo, no habría forma de "editar sin
   * aplicar todavía".
   */
  const filters = ref<OfferFilterState>(emptyFilters())
  const appliedFilters = ref<OfferFilterState>(emptyFilters())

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
    filters.value.priceRange = [...priceBounds.value]
    filters.value.durationRange = [...durationRange]
    appliedFilters.value.priceRange = [...priceBounds.value]
    appliedFilters.value.durationRange = [...durationRange]
  }

  /*
   * Opciones con label legible (sidebar y drawer emiten la misma respuesta del
   * mismo endpoint) — se usan solo para armar el texto de los chips de filtros
   * activos, no para la lógica de filtrado en sí.
   */
  function onOptionsLoaded(options: OfferFilters) {
    filterOptions.value = options
  }

  /** Chips removibles de filtros activos, mostrados arriba del grid. */
  const activeFilterChips = computed<ActiveFilterChip[]>(() => {
    const opts = filterOptions.value
    if (!opts) return []

    const chips: ActiveFilterChip[] = []
    const f = appliedFilters.value

    for (const value of f.types) {
      const opt = opts.types.find(o => o.value === value)
      chips.push({ key: 'types', value, label: opt?.label ?? value })
    }
    for (const value of f.tags) {
      const opt = opts.tags.find(o => o.id === value)
      chips.push({ key: 'tags', value, label: opt?.name ?? String(value) })
    }
    for (const value of f.teachers) {
      const opt = opts.teachers.find(o => o.publicId === value)
      chips.push({ key: 'teachers', value, label: opt?.name ?? value })
    }
    for (const value of f.currencies) {
      const opt = opts.currencies.find(o => o.id === value)
      chips.push({ key: 'currencies', value, label: opt ? `${opt.name} (${opt.code})` : String(value) })
    }

    return chips
  })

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

  function loadPrograms() {
    const f = appliedFilters.value
    const params: OfferQueryParams = {
      page:  String(currentPage.value),
      limit: String(PAGE_SIZE),
      order: sortToOrder[sortBy.value] ?? 'enrollment_end_date:desc',
    }

    if (f.types.length)      params.types      = f.types
    if (f.tags.length)       params.tags       = f.tags
    if (f.teachers.length)   params.teachers   = f.teachers
    if (f.currencies.length) params.currencies = f.currencies

    // Solo se manda price_min/max si el usuario angostó el rango real: mandar
    // siempre los límites completos es inofensivo pero innecesario, y evita
    // filtrar de más si los límites todavía no cargaron (placeholder [0,0]).
    // El precio se filtra dentro de la moneda del slider (`price_currency`).
    const [priceLow, priceHigh] = appliedPriceBounds.value
    const priceNarrowed = f.priceRange[0] > priceLow || f.priceRange[1] < priceHigh
    if (f.priceRange[0] > priceLow) params.price_min = f.priceRange[0]
    if (f.priceRange[1] < priceHigh) params.price_max = f.priceRange[1]
    const opts = filterOptions.value
    const priceCurrency = opts && priceNarrowed
      ? resolvePriceCurrency(opts.currencies, f.currencies, opts.defaultCurrencyId)
      : null
    if (priceCurrency) params.price_currency = priceCurrency.id
    if (f.durationRange[0] > durationBounds.value[0]) params.duration_min = f.durationRange[0]
    if (f.durationRange[1] < durationBounds.value[1]) params.duration_max = f.durationRange[1]

    offerStore.fetch(params)
  }

  function onPageChange(page: number) {
    if (page < 1 || page > totalPages.value) return
    currentPage.value = page
    loadPrograms()
  }

  watch(() => offerStore.error, (err) => { if (err) toastStore.showToastError({ detail: err }) })
  watch(sortBy, () => { currentPage.value = 1; loadPrograms() })

  onMounted(loadPrograms)

  return {
    offerStore, currentPage, drawerOpen, viewMode, sortBy,
    filters, appliedFilters, onRangesLoaded, onOptionsLoaded,
    activeFilterChips, activeFilterCount, applyFilters, removeFilterValue, clearAllFilters,
    programs, totalCount, totalPages, pageNumbers, onPageChange, loadPrograms,
  }
}
