import { safeHref } from "@/shared/utils/safe-url";
import type { GridUiColumnProps } from "../column/type";
import { formatNumber } from "@/shared/utils/format";
import { FilterMatchMode } from "@primevue/core";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import "@/shared/utils/dayjs-date-only";
import "dayjs/locale/es";
import type {
  DataTableFilterMeta,
  DataTableFilterMetaData,
  DataTableOperatorFilterMetaData,
} from "primevue/datatable";
dayjs.extend(utc);
dayjs.locale("es");

/** `field` puede ser una clave de T o una columna virtual (updated_at, status, actions). */
const cellValue = <T>(col: GridUiColumnProps<T>, row: T): unknown =>
  (row as Record<PropertyKey, unknown>)[col.field];

export const formatValue = <T>(col: GridUiColumnProps<T>, row: T) => {
  const value = cellValue(col, row);
  switch (col.type) {
    case "currency":
      return formatCurrency(col, row);
    case "number":
      return typeof value === "number" || typeof value === "string"
        ? formatNumber(value, col.number?.formatOptions)
        : "";
    case "date": {
      const fmt = col.date?.format ?? "DD/MM/YYYY hh:mm:ss A";
      return typeof value === "string" ||
        typeof value === "number" ||
        value instanceof Date ||
        dayjs.isDayjs(value)
        ? dayjs(value).format(fmt)
        : "";
    }
    default:
      return value;
  }
};

export const formatCurrency = <T>(col: GridUiColumnProps<T>, row: T) => {
  const cfg = col.currency ?? {};
  const value = cellValue(col, row);
  // El símbolo lo define la columna (fijo o por fila desde la API): sin él no se supone ninguno.
  const symbol = (cfg.key ? row[cfg.key] : cfg.symbol) ?? "";
  const formatted =
    typeof value === "number" || typeof value === "string"
      ? formatNumber(value, col.number?.formatOptions)
      : "";
  if (!symbol) return formatted;
  return cfg.position === "right"
    ? `${formatted} ${symbol}`
    : `${symbol} ${formatted}`;
};

export const formatUrlValue = <T>(col: GridUiColumnProps<T>, row: T) => {
  const cfg = col.url ?? {};
  const value = cellValue(col, row);
  const href = cfg.hrefKey ? row[cfg.hrefKey] : value;
  const text = cfg.textKey
    ? (row[cfg.textKey] ?? cfg.fallbackText ?? href)
    : (cfg.fallbackText ?? href);
  return { href: safeHref(href), text };
};

export const buildFiltersFromColumns = <T>(
  columns: GridUiColumnProps<T>[],
): DataTableFilterMeta => {
  return columns.reduce<DataTableFilterMeta>((acc, column) => {
    if (!column.field || !column.filter) return acc;
    acc[String(column.field)] =
      column.filter as DataTableOperatorFilterMetaData;
    return acc;
  }, {});
};
/** Sin valor útil: null, texto vacío o lista vacía (selector múltiple sin marcar). */
const isEmptyFilterValue = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);

const isSimpleFilter = (filter: unknown): filter is DataTableFilterMetaData =>
  typeof filter === "object" &&
  filter !== null &&
  "matchMode" in filter &&
  "value" in filter;

const isOperatorFilter = (
  filter: unknown,
): filter is DataTableOperatorFilterMetaData =>
  typeof filter === "object" && filter !== null && "constraints" in filter;

/** Solo las columnas de texto ofrecen elegir el modo de coincidencia. */
export const hasMatchModes = <T>(col: GridUiColumnProps<T>): boolean =>
  !!col.showFilterMenu &&
  col.showFilterMatchModes !== false &&
  (col.filterConfig?.component ?? "input") === "input";

/** Mapa `field` → `filterKey` de las columnas que filtran con otra clave. */
export const buildFilterKeyMap = <T>(
  columns: GridUiColumnProps<T>[],
): Record<string, string> =>
  columns.reduce<Record<string, string>>((acc, column) => {
    if (column.filterKey) acc[String(column.field)] = column.filterKey;
    return acc;
  }, {});

const LIST_MATCH_MODES: string[] = [
  FilterMatchMode.IN,
  "notin",
  FilterMatchMode.BETWEEN,
];

/** Una lista solo tiene sentido con un modo de lista; con otro, se trata como IN. */
const normalizeListMode = (
  filter: DataTableFilterMetaData,
): DataTableFilterMetaData =>
  Array.isArray(filter.value) &&
  !LIST_MATCH_MODES.includes(String(filter.matchMode))
    ? { ...filter, matchMode: FilterMatchMode.IN }
    : filter;

/**
 * Rango de fechas con un solo día elegido (`[desde, null]`): se filtra ese día.
 * Una fecha sola repite el día; con hora (UTC) se cierra al final del día del navegador.
 */
const completeRange = (
  filter: DataTableFilterMetaData,
): DataTableFilterMetaData => {
  const { value, matchMode } = filter;
  if (matchMode !== FilterMatchMode.BETWEEN || !Array.isArray(value)) return filter;
  const [from, to] = value;
  if (typeof from !== "string" || to) return filter;
  const end = from.includes(" ")
    ? dayjs.utc(from).local().endOf("day").utc().format("YYYY-MM-DD HH:mm:ss")
    : from;
  return { ...filter, value: [from, end] };
};

export const primeToApiFilters = (
  filters: DataTableFilterMeta,
  keyMap: Record<string, string> = {},
): Record<string, DataTableFilterMetaData> => {
  const result: Record<string, DataTableFilterMetaData> = {};

  for (const field in filters) {
    const filter = filters[field];
    const apiField = keyMap[field] ?? field;

    // 🟢 filtro simple
    if (isSimpleFilter(filter)) {
      if (!isEmptyFilterValue(filter.value)) {
        result[apiField] = completeRange(normalizeListMode(filter));
      }
      continue;
    }

    // 🟡 filtro con constraints → tomar SOLO la última válida
    if (isOperatorFilter(filter)) {
      const lastValid = [...filter.constraints]
        .reverse()
        .find((c) => !isEmptyFilterValue(c.value));

      if (lastValid) {
        result[apiField] = completeRange(normalizeListMode(lastValid));
      }
    }
  }

  return result;
};

const TEXT_MATCH_MODES: string[] = [
  FilterMatchMode.CONTAINS,
  FilterMatchMode.NOT_CONTAINS,
  FilterMatchMode.STARTS_WITH,
  FilterMatchMode.ENDS_WITH,
];

const isFreeText = (filter: DataTableFilterMetaData): boolean =>
  typeof filter.value === "string" &&
  TEXT_MATCH_MODES.includes(String(filter.matchMode));

/**
 * Filtros aptos para guardarse en el navegador: se quitan los de texto libre
 * (DNI, nombre, correo que el usuario escribió) y se conservan los de lista,
 * fecha o selección. El resto del estado del grid no cambia.
 *
 * `textFields`: columnas de texto con selector de modo; ahí "Igual a" y
 * "Distinto de" también llevan lo escrito, así que se omiten enteras.
 */
export const persistableFilters = (
  filters: DataTableFilterMeta | undefined,
  textFields: string[] = [],
): DataTableFilterMeta => {
  const result: DataTableFilterMeta = {};

  for (const field in filters ?? {}) {
    if (textFields.includes(field)) continue;
    const filter = filters?.[field];
    if (isSimpleFilter(filter)) {
      if (!isFreeText(filter)) result[field] = filter;
    } else if (isOperatorFilter(filter)) {
      result[field] = {
        ...filter,
        constraints: filter.constraints.map((c) =>
          isFreeText(c) ? { ...c, value: null } : c,
        ),
      };
    } else if (filter !== undefined) {
      result[field] = filter;
    }
  }

  return result;
};
