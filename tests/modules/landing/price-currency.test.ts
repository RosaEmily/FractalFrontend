import { describe, expect, it } from "vitest";
import { priceRangeFor, resolvePriceCurrency } from "@/modules/landing/utils/price-currency";
import type { OfferFilterCurrencyOption } from "@/modules/landing/models/offer.model";

const cur = (id: number, code: string, min: number, max: number): OfferFilterCurrencyOption => ({
  id, code, symbol: code, name: code, count: 1, priceRange: { min, max },
});
const list = [cur(1, "PEN", 250, 700), cur(2, "USD", 50, 120)];

describe("moneda del slider de precio", () => {
  it("sin selección usa la moneda por defecto del backend", () => {
    expect(resolvePriceCurrency(list, [], 1)?.code).toBe("PEN");
    expect(priceRangeFor(list, [], 2)).toEqual({ min: 50, max: 120 });
  });

  it("con una moneda elegida usa su propio rango", () => {
    expect(priceRangeFor(list, [2], 1)).toEqual({ min: 50, max: 120 });
  });

  it("con varias elegidas prefiere la de por defecto si está entre ellas", () => {
    expect(resolvePriceCurrency(list, [2, 1], 1)?.code).toBe("PEN");
    expect(resolvePriceCurrency(list, [2], null)?.code).toBe("USD");
  });

  it("sin opciones devuelve un rango vacío", () => {
    expect(resolvePriceCurrency([], [], null)).toBeNull();
    expect(priceRangeFor([], [], null)).toEqual({ min: 0, max: 0 });
  });
});
