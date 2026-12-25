import { describe, expect, it } from "vitest";
import { buildProgramQuery, parseProgramQuery } from "@/modules/landing/utils/program-query";

const SORTS = ["recent", "price_asc"];

describe("filtros de programas en la URL", () => {
  it("ida y vuelta conserva filtros, rangos, orden y página", () => {
    const query = {
      types: "course", tags: "3,7", teachers: "abc", currencies: "1",
      price_min: "50", price_max: "200", duration_min: "2", duration_max: "6",
      sort: "price_asc", page: "2",
    };
    expect(buildProgramQuery(parseProgramQuery(query, SORTS), "recent")).toEqual(query);
  });

  it("sin filtros la URL queda limpia", () => {
    expect(buildProgramQuery(parseProgramQuery({}, SORTS), "recent")).toEqual({});
  });

  it("descarta los valores que la API rechazaría", () => {
    const state = parseProgramQuery(
      { types: "otro", tags: "x,-1,4,4", currencies: "0", price_min: "abc", sort: "nada", page: "-3" },
      SORTS,
    );
    expect(buildProgramQuery(state, "recent")).toEqual({ tags: "4" });
  });
});
