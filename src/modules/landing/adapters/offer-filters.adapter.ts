import type {
  OfferFilterRangeDTO,
  OfferFiltersDTO,
} from "../dto/offer-filters.dto";
import type { OfferFilterRange, OfferFilters } from "../models/offer.model";

/*
 * Con ninguna oferta activa, `duration_range` y el rango de cada moneda llegan
 * `{ min: null, max: null }` (sin filas que agregar). El slider necesita
 * SIEMPRE un rango numérico: se cae a `fallback` en vez de propagar `null`.
 */
function toRange(dto: OfferFilterRangeDTO, fallback: OfferFilterRange): OfferFilterRange {
  const min = dto.min === null ? null : Number(dto.min);
  const max = dto.max === null ? null : Number(dto.max);

  if (min === null || max === null || Number.isNaN(min) || Number.isNaN(max)) {
    return fallback;
  }

  return { min, max };
}

export const OfferFiltersAdapter = {
  one: (dto: OfferFiltersDTO): OfferFilters => ({
    types: dto.types,
    tags: dto.tags,
    teachers: dto.teachers.map((t) => ({
      publicId: t.public_id,
      name: t.name,
      count: t.count,
    })),
    currencies: dto.currencies.map((c) => ({
      id: c.id,
      code: c.code,
      symbol: c.symbol,
      name: c.name,
      count: c.count,
      priceRange: toRange({ min: c.min_price, max: c.max_price }, { min: 0, max: 1 }),
    })),
    defaultCurrencyId: dto.default_currency_id,
    durationRange: toRange(dto.duration_range, { min: 1, max: 1 }),
    statuses: dto.statuses,
    startMonths: dto.start_months,
    days: dto.days,
    shifts: dto.shifts,
    seatsCount: dto.has_seats?.count,
    programs: dto.programs,
  }),
};
