import { describe, expect, it } from "vitest";
import {
  buildCatalogQuery, catalogChips, catalogParams, filterGroups, parseCatalogQuery, toggled,
} from "@/modules/landing/utils/program-catalog";
import type { OfferFilters } from "@/modules/landing/models/offer.model";

const options: OfferFilters = {
  types: [{ value: "course", label: "Curso", count: 2 }],
  tags: [{ id: 3, name: "BIM", count: 1 }],
  teachers: [],
  currencies: [{ id: 1, code: "PEN", symbol: "S/", name: "Sol", count: 2, priceRange: { min: 100, max: 500 } }],
  defaultCurrencyId: 1,
  durationRange: { min: 1, max: 4 },
};

describe("catálogo de programas en la URL", () => {
  it("ida y vuelta conserva los filtros nuevos y los heredados", () => {
    const query = {
      types: "course", price_min: "200", statuses: "open,ongoing", start_months: "2027-01",
      days: "monday", shifts: "night", has_seats: "1", view: "list", sort: "price_asc", page: "2",
    };
    expect(buildCatalogQuery(parseCatalogQuery(query))).toEqual(query);
  });

  it("descarta los valores que la API rechazaría", () => {
    const state = parseCatalogQuery({
      statuses: "ended", start_months: "2027-13", days: "lunes", shifts: "evening", has_seats: "0", view: "x",
    });
    expect(buildCatalogQuery(state)).toEqual({});
  });
});

describe("parámetros del listado", () => {
  it("pide 12 por página y los recientes por id", () => {
    expect(catalogParams(parseCatalogQuery({}), null)).toEqual({ page: "1", limit: "12", order: "id:desc" });
  });

  it("filtra el precio dentro de una moneda y recorta lo que sale del rango", () => {
    const state = parseCatalogQuery({ price_min: "200", price_max: "9000", has_seats: "1", shifts: "night" });
    expect(catalogParams(state, options)).toMatchObject({ price_min: 200, price_currency: 1, has_seats: 1, shifts: ["night"] });
    expect(catalogParams(state, options).price_max).toBeUndefined();
  });
});

describe("panel de filtros", () => {
  it("oculta las secciones que la API no manda", () => {
    expect(filterGroups(options).map((g) => g.key)).toEqual(["types", "tags", "currencies"]);
  });

  it("muestra la semana completa y los meses con año si hay dos", () => {
    const groups = filterGroups({
      ...options,
      days: [{ value: "monday", label: "Lunes", count: 2 }],
      startMonths: [{ value: "2027-01", label: "", count: 1 }, { value: "2026-12", label: "", count: 1 }],
      seatsCount: 0,
    });
    expect(groups.find((g) => g.key === "days")?.items).toHaveLength(7);
    expect(groups.find((g) => g.key === "start_months")?.items.map((i) => i.label)).toEqual(["Diciembre 2026", "Enero 2027"]);
    expect(groups.some((g) => g.key === "has_seats")).toBe(false);
  });

  it("marcar vuelve a la página 1 y cambiar de moneda suelta el rango de precio", () => {
    const state = parseCatalogQuery({ page: "3", price_min: "200" });
    expect(toggled(state, "currencies", "1")).toMatchObject({ page: 1, currencies: [1], priceMin: undefined });
  });

  it("cada chip quita solo lo suyo", () => {
    const chips = catalogChips(parseCatalogQuery({ types: "course", tags: "3", duration_min: "2" }), options);
    expect(chips.map((c) => c.label)).toEqual(["Curso", "BIM", "2 a 4 meses"]);
    expect(buildCatalogQuery(chips[1]!.next)).toEqual({ types: "course", duration_min: "2" });
  });
});
