import type { OfferFilterCurrencyOption, OfferFilterRange } from "../models/offer.model";

/** Rango de respaldo mientras no hay opciones cargadas o no hay ofertas activas. */
export const EMPTY_PRICE_RANGE: OfferFilterRange = { min: 0, max: 0 };

/**
 * Moneda en la que trabaja el slider de precio. Los precios de monedas
 * distintas no se comparan, así que siempre es UNA: la elegida por el usuario
 * (si marcó varias, la moneda por defecto del backend si está entre ellas, o la
 * primera marcada) o, sin selección, la moneda por defecto que calcula el backend.
 */
export function resolvePriceCurrency(
  currencies: OfferFilterCurrencyOption[],
  selectedIds: number[],
  defaultId: number | null,
): OfferFilterCurrencyOption | null {
  const byId = (id: number | null | undefined) => currencies.find((c) => c.id === id) ?? null;
  const selected = selectedIds.filter((id) => byId(id));

  const id = selected.length
    ? (defaultId !== null && selected.includes(defaultId) ? defaultId : selected[0])
    : defaultId;

  return byId(id) ?? currencies[0] ?? null;
}

/** Rango de precio de la moneda resuelta. */
export function priceRangeFor(
  currencies: OfferFilterCurrencyOption[],
  selectedIds: number[],
  defaultId: number | null,
): OfferFilterRange {
  return resolvePriceCurrency(currencies, selectedIds, defaultId)?.priceRange ?? EMPTY_PRICE_RANGE;
}
