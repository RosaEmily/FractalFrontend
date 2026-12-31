import type { LocationQuery } from "vue-router";
import { buildProgramQuery, parseProgramQuery, type ProgramQueryState } from "./program-query";
import { priceRangeFor, resolvePriceCurrency } from "./price-currency";
import type { OfferFilters, OfferFilterOption } from "../models/offer.model";
import type { OfferQueryParams } from "../models/offer-query.model";

/**
 * Catálogo v7: los parámetros de `program-query` (mismos nombres) más estado,
 * mes de inicio, días, turno, cupos y vista.
 */
export const CATALOG_PAGE_SIZE = 12;

export const CATALOG_SORTS = [
  { value: "recent", label: "Más recientes", order: "id:desc", sep: false },
  { value: "price_asc", label: "Menor precio", order: "price:asc", sep: true },
  { value: "price_desc", label: "Mayor precio", order: "price:desc", sep: false },
  { value: "duration_asc", label: "Menor duración", order: "duration_months:asc", sep: true },
  { value: "duration_desc", label: "Mayor duración", order: "duration_months:desc", sep: false },
];

const STATUSES = ["open", "upcoming", "ongoing"];
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const SHIFTS = ["morning", "afternoon", "night"];
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export const EXTRA_KEYS = ["statuses", "start_months", "days", "shifts"] as const;
export const LIST_KEYS = ["types", ...EXTRA_KEYS, "tags", "teachers", "currencies"] as const;
export type ListKey = (typeof LIST_KEYS)[number];

export interface CatalogState extends ProgramQueryState {
  statuses: string[];
  start_months: string[];
  days: string[];
  shifts: string[];
  hasSeats: boolean;
  view: "grid" | "list";
}

function pick(value: LocationQuery[string] | undefined, valid: (item: string) => boolean, max: number) {
  return [...new Set(String(value ?? "").split(",").filter(valid))].slice(0, max);
}

export function parseCatalogQuery(query: LocationQuery): CatalogState {
  return {
    ...parseProgramQuery(query, CATALOG_SORTS.map((s) => s.value)),
    statuses: pick(query.statuses, (v) => STATUSES.includes(v), 3),
    start_months: pick(query.start_months, (v) => MONTH.test(v), 24),
    days: pick(query.days, (v) => DAYS.includes(v), 7),
    shifts: pick(query.shifts, (v) => SHIFTS.includes(v), 3),
    hasSeats: query.has_seats === "1",
    view: query.view === "list" ? "list" : "grid",
  };
}

export function buildCatalogQuery(state: CatalogState): Record<string, string> {
  const query = buildProgramQuery(state, "recent");
  for (const key of EXTRA_KEYS) if (state[key].length) query[key] = state[key].join(",");
  if (state.hasSeats) query.has_seats = "1";
  if (state.view === "list") query.view = "list";
  return query;
}

/** Sin filtros ni página; conserva el orden y la vista. */
export function clearedCatalog(state: CatalogState): CatalogState {
  return { ...parseCatalogQuery({}), sort: state.sort, view: state.view };
}

export interface Bounds {
  min: number;
  max: number;
}

export function priceBounds(options: OfferFilters | null, currencies: number[]): Bounds {
  return options ? priceRangeFor(options.currencies, currencies, options.defaultCurrencyId) : { min: 0, max: 0 };
}

const clamp = (value: number | undefined, fallback: number, { min, max }: Bounds) =>
  value === undefined ? fallback : Math.min(Math.max(value, min), max);

/** Rango elegido dentro de sus límites; `undefined` si es el rango completo o no hay rango. */
export function narrowed(low: number | undefined, high: number | undefined, bounds: Bounds): [number, number] | undefined {
  if (bounds.max <= bounds.min) return undefined;
  const range: [number, number] = [clamp(low, bounds.min, bounds), clamp(high, bounds.max, bounds)];
  return range[0] > bounds.min || range[1] < bounds.max ? range : undefined;
}

export function catalogParams(state: CatalogState, options: OfferFilters | null): OfferQueryParams {
  const params: OfferQueryParams = {
    page: String(state.page),
    limit: String(CATALOG_PAGE_SIZE),
    order: CATALOG_SORTS.find((s) => s.value === state.sort)?.order ?? "id:desc",
  };
  for (const key of ["types", "teachers", ...EXTRA_KEYS] as const) if (state[key].length) params[key] = state[key];
  if (state.tags.length) params.tags = state.tags;
  if (state.currencies.length) params.currencies = state.currencies;
  if (state.hasSeats) params.has_seats = 1;

  const bounds = priceBounds(options, state.currencies);
  const price = narrowed(state.priceMin, state.priceMax, bounds);
  if (options && price) {
    if (price[0] > bounds.min) params.price_min = price[0];
    if (price[1] < bounds.max) params.price_max = price[1];
    const currency = resolvePriceCurrency(options.currencies, state.currencies, options.defaultCurrencyId);
    if (currency) params.price_currency = currency.id;
  }
  /* La duración no depende de las opciones: la API ya valida el rango. */
  if (state.durationMin !== undefined) params.duration_min = state.durationMin;
  if (state.durationMax !== undefined) params.duration_max = state.durationMax;
  return params;
}

export type GroupKind = "tiles" | "rows" | "duo" | "switch" | "pills";

export interface FilterItem {
  value: string;
  label: string;
  count: number;
}

export interface FilterGroup {
  key: ListKey | "has_seats";
  label: string;
  kind: GroupKind;
  items: FilterItem[];
}

const DAY_LABELS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const SHIFT_LABELS: Record<string, string> = { morning: "Mañana", afternoon: "Tarde", night: "Noche" };
const STATUS_LABELS: Record<string, string> = {
  open: "Matrícula abierta",
  upcoming: "Próximo inicio",
  ongoing: "En curso · matrícula abierta",
};

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function monthLabel(value: string, withYear: boolean): string {
  const [year, month] = value.split("-").map(Number);
  const name = capital(new Date(year ?? 0, (month ?? 1) - 1, 1).toLocaleDateString("es-PE", { month: "long" }));
  return withYear ? `${name} ${year}` : name;
}

/** Secciones de casillas, en el orden del panel; las que no traen opciones no salen. */
export function filterGroups(options: OfferFilters): FilterGroup[] {
  const keep = (list: OfferFilterOption[] | undefined) => list ?? [];
  const months = [...keep(options.startMonths)].sort((a, b) => a.value.localeCompare(b.value));
  const withYear = new Set(months.map((m) => m.value.slice(0, 4))).size > 1;
  const days = keep(options.days);

  const groups: FilterGroup[] = [
    { key: "types", label: "Tipo", kind: "tiles", items: options.types },
    {
      key: "statuses", label: "Matrícula", kind: "rows",
      items: STATUSES.flatMap((value) => keep(options.statuses).filter((s) => s.value === value))
        .map((s) => ({ ...s, label: s.label || (STATUS_LABELS[s.value] ?? s.value) })),
    },
    { key: "start_months", label: "Empieza en", kind: "duo", items: months.map((m) => ({ ...m, label: monthLabel(m.value, withYear) })) },
    {
      /* La semana completa: los días sin programas se ven apagados. */
      key: "days", label: "Días de clase", kind: "duo",
      items: days.length
        ? DAYS.map((value, i) => ({ value, label: DAY_LABELS[i] ?? value, count: days.find((d) => d.value === value)?.count ?? 0 }))
        : [],
    },
    {
      key: "shifts", label: "Horario", kind: "tiles",
      items: SHIFTS.flatMap((value) => keep(options.shifts).filter((s) => s.value === value))
        .map((s) => ({ ...s, label: SHIFT_LABELS[s.value] ?? s.label })),
    },
    {
      key: "has_seats", label: "Cupos", kind: "switch",
      items: options.seatsCount ? [{ value: "1", label: "Con cupos disponibles", count: options.seatsCount }] : [],
    },
    { key: "tags", label: "Temas", kind: "pills", items: options.tags.map((t) => ({ value: String(t.id), label: t.name, count: t.count })) },
    {
      key: "currencies", label: "Moneda", kind: "pills",
      items: options.currencies.map((c) => ({ value: String(c.id), label: `${c.name} (${c.code})`, count: c.count })),
    },
    { key: "teachers", label: "Docente", kind: "rows", items: options.teachers.map((t) => ({ value: t.publicId, label: t.name, count: t.count })) },
  ];
  return groups.filter((g) => g.items.length);
}

export function isSelected(state: CatalogState, key: FilterGroup["key"], value: string): boolean {
  if (key === "has_seats") return state.hasSeats;
  return (state[key] as (string | number)[]).some((v) => String(v) === value);
}

/** Marca o desmarca una casilla y vuelve a la primera página. */
export function toggled(state: CatalogState, key: FilterGroup["key"], value: string): CatalogState {
  const on = !isSelected(state, key, value);
  if (key === "has_seats") return { ...state, hasSeats: on, page: 1 };
  const rest = (state[key] as (string | number)[]).map(String).filter((v) => v !== value);
  const list = on ? [...rest, value] : rest;
  const next: CatalogState = {
    ...state,
    [key]: key === "tags" || key === "currencies" ? list.map(Number) : list,
    page: 1,
  };
  /* Cambia la moneda del deslizador: el rango de precio elegido ya no aplica. */
  if (key === "currencies") next.priceMin = next.priceMax = undefined;
  return next;
}

export const money = (value: number, symbol: string) => `${symbol} ${value.toLocaleString("es-PE")}`;
export const monthsText = (value: number) => `${value} ${value === 1 ? "mes" : "meses"}`;

export interface CatalogChip {
  id: string;
  label: string;
  next: CatalogState;
}

export function catalogChips(state: CatalogState, options: OfferFilters | null): CatalogChip[] {
  const groups = options ? filterGroups(options) : [];
  const chips: CatalogChip[] = [];
  const add = (key: FilterGroup["key"], value: string) => {
    const known = groups.find((g) => g.key === key)?.items.find((i) => i.value === value);
    const fallback =
      key === "has_seats" ? "Con cupos disponibles"
      : key === "start_months" ? monthLabel(value, true)
      : key === "shifts" ? (SHIFT_LABELS[value] ?? value)
      : key === "statuses" ? (STATUS_LABELS[value] ?? value)
      : key === "days" ? (DAY_LABELS[DAYS.indexOf(value)] ?? value)
      : value;
    chips.push({ id: `${key}:${value}`, label: known?.label ?? fallback, next: toggled(state, key, value) });
  };
  for (const key of ["types", ...EXTRA_KEYS] as const) state[key].forEach((v) => add(key, v));
  if (state.hasSeats) add("has_seats", "1");
  /* Sin las opciones no hay nombres que mostrar para temas, moneda y docente. */
  if (options) for (const key of ["tags", "currencies", "teachers"] as const) state[key].forEach((v) => add(key, String(v)));

  const bounds = priceBounds(options, state.currencies);
  const price = narrowed(state.priceMin, state.priceMax, bounds);
  if (options && price) {
    const symbol = resolvePriceCurrency(options.currencies, state.currencies, options.defaultCurrencyId)?.symbol ?? "";
    chips.push({
      id: "price",
      label: `${money(price[0], symbol)} a ${money(price[1], symbol)}`,
      next: { ...state, priceMin: undefined, priceMax: undefined, page: 1 },
    });
  }
  const { durationMin: from, durationMax: to } = state;
  if (from !== undefined || to !== undefined) {
    const low = from ?? options?.durationRange.min ?? 1;
    const high = to ?? options?.durationRange.max ?? low;
    chips.push({
      id: "duration",
      label: low === high ? monthsText(low) : `${low} a ${monthsText(high)}`,
      next: { ...state, durationMin: undefined, durationMax: undefined, page: 1 },
    });
  }
  return chips;
}
