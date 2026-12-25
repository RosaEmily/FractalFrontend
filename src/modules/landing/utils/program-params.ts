import type { OfferFilters, OfferFilterState } from '@/modules/landing/models/offer.model'
import type { OfferQueryParams } from '@/modules/landing/models/offer-query.model'
import { resolvePriceCurrency } from '@/modules/landing/utils/price-currency'

export const PAGE_SIZE = 9

/** Agrupado por criterio; cada etiqueta se entiende sola una vez elegida. */
export const sortGroups = [
  { group: 'Novedades', items: [{ label: 'Más recientes', value: 'recent' }] },
  { group: 'Precio', items: [
    { label: 'Menor precio', value: 'price_asc' },
    { label: 'Mayor precio', value: 'price_desc' },
  ] },
  { group: 'Duración', items: [
    { label: 'Menor duración', value: 'duration_asc' },
    { label: 'Mayor duración', value: 'duration_desc' },
  ] },
]

export const sortOptions = sortGroups.flatMap(({ items }) => items)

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

interface OfferParamsInput {
  filters: OfferFilterState
  options: OfferFilters | null
  priceBounds: [number, number]
  durationBounds: [number, number]
  page: number
  sort: string
}

export function buildOfferParams({ filters: f, options, priceBounds, durationBounds, page, sort }: OfferParamsInput): OfferQueryParams {
  const params: OfferQueryParams = {
    page:  String(page),
    limit: String(PAGE_SIZE),
    order: sortToOrder[sort] ?? 'enrollment_end_date:desc',
  }

  if (f.types.length)      params.types      = f.types
  if (f.tags.length)       params.tags       = f.tags
  if (f.teachers.length)   params.teachers   = f.teachers
  if (f.currencies.length) params.currencies = f.currencies

  // Solo se manda price_min/max si el usuario angostó el rango real: mandar
  // siempre los límites completos es inofensivo pero innecesario, y evita
  // filtrar de más si los límites todavía no cargaron (placeholder [0,0]).
  // El precio se filtra dentro de la moneda del slider (`price_currency`).
  const [priceLow, priceHigh] = priceBounds
  const priceNarrowed = f.priceRange[0] > priceLow || f.priceRange[1] < priceHigh
  if (f.priceRange[0] > priceLow) params.price_min = f.priceRange[0]
  if (f.priceRange[1] < priceHigh) params.price_max = f.priceRange[1]
  const priceCurrency = options && priceNarrowed
    ? resolvePriceCurrency(options.currencies, f.currencies, options.defaultCurrencyId)
    : null
  if (priceCurrency) params.price_currency = priceCurrency.id
  if (f.durationRange[0] > durationBounds[0]) params.duration_min = f.durationRange[0]
  if (f.durationRange[1] < durationBounds[1]) params.duration_max = f.durationRange[1]

  return params
}

interface ActiveFilterChip {
  key: 'types' | 'tags' | 'teachers' | 'currencies'
  value: string | number
  label: string
}

/** Chips removibles de filtros activos, mostrados arriba del grid. */
export function buildFilterChips(opts: OfferFilters | null, f: OfferFilterState): ActiveFilterChip[] {
  if (!opts) return []

  const chips: ActiveFilterChip[] = []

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
}
