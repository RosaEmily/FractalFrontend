import type { LocationQuery } from "vue-router";

type QueryValue = LocationQuery[string] | undefined;

/**
 * Filtros de /programs en la URL, para poder compartir el enlace. Los valores
 * inválidos se descartan: la API responde 422 y la pantalla quedaría en error.
 */
export interface ProgramQueryState {
  types: string[];
  tags: number[];
  teachers: string[];
  currencies: number[];
  priceMin?: number;
  priceMax?: number;
  durationMin?: number;
  durationMax?: number;
  sort: string;
  page: number;
}

const OFFER_TYPES = ["course", "learning_path"];
const MAX_INT = 2147483647;

function list(value: QueryValue, max: number): string[] {
  const items = String(value ?? "").split(",").filter((item) => item !== "" && item.length <= 128);
  return [...new Set(items)].slice(0, max);
}

function toNumber(value: QueryValue, max: number): number | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const number = Number(value);
  return number >= 0 && number <= max ? number : undefined;
}

const isId = (id: number) => Number.isInteger(id) && id > 0 && id <= MAX_INT;

export function parseProgramQuery(query: LocationQuery, sorts: string[]): ProgramQueryState {
  const page = Number(query.page);
  const integer = (value: number | undefined) => (value === undefined ? undefined : Math.round(value));

  return {
    types: list(query.types, 10).filter((type) => OFFER_TYPES.includes(type)),
    tags: list(query.tags, 50).map(Number).filter(isId),
    teachers: list(query.teachers, 50),
    currencies: list(query.currencies, 20).map(Number).filter(isId),
    priceMin: toNumber(query.price_min, 99999999.99),
    priceMax: toNumber(query.price_max, 99999999.99),
    durationMin: integer(toNumber(query.duration_min, 1200)),
    durationMax: integer(toNumber(query.duration_max, 1200)),
    sort: sorts.find((sort) => sort === query.sort) ?? sorts[0] ?? "",
    page: Number.isInteger(page) && page >= 1 && page <= 10000 ? page : 1,
  };
}

/** Solo lo que se aparta del estado inicial: sin filtros, la URL queda limpia. */
export function buildProgramQuery(state: ProgramQueryState, defaultSort: string): Record<string, string> {
  const query: Record<string, string> = {};

  for (const key of ["types", "tags", "teachers", "currencies"] as const) {
    if (state[key].length) query[key] = state[key].join(",");
  }
  const ranges = {
    price_min: state.priceMin,
    price_max: state.priceMax,
    duration_min: state.durationMin,
    duration_max: state.durationMax,
  };
  for (const [key, value] of Object.entries(ranges)) {
    if (value !== undefined) query[key] = String(value);
  }
  if (state.sort !== defaultSort) query.sort = state.sort;
  if (state.page > 1) query.page = String(state.page);

  return query;
}
