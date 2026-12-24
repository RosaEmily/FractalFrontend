import { FilterMatchMode } from "@primevue/core";
import type { GridUiColumnProps } from "@/shared/components/type";

/**
 * Configuración de filtro lista para esparcir en una columna del listado:
 * `{ header: "Mensaje", field: "message", ...textFilter("Texto", "message") }`.
 *
 * `filterKey` es la columna REAL de la API (snake_case): `field` suele ser el
 * nombre camelCase del modelo y la API no lo conoce.
 */
type ColumnFilter = Pick<
  GridUiColumnProps<Record<string, unknown>>,
  "filterKey" | "showFilterMenu" | "showFilterMatchModes" | "filter" | "filterConfig"
>;

/** Búsqueda por texto contenido. */
export const textFilter = (placeholder: string, filterKey: string): ColumnFilter => ({
  filterKey,
  showFilterMenu: true,
  showFilterMatchModes: false,
  filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
  filterConfig: { component: "input", inputProps: { placeholder } },
});

/**
 * Rango de fechas (día inicial y final, ambos incluidos: la API completa el
 * final hasta las 23:59:59 cuando solo viene la fecha).
 */
export const dateRangeFilter = (filterKey: string): ColumnFilter => ({
  filterKey,
  showFilterMenu: true,
  showFilterMatchModes: false,
  filter: { value: null, matchMode: FilterMatchMode.BETWEEN },
  filterConfig: {
    component: "datepicker",
    datepickerProps: {
      selectionMode: "range",
      dayjsFormatValue: "YYYY-MM-DD",
    },
  },
});

/**
 * Rango de días sobre una columna de fecha Y HORA (guardada en UTC): se envían el
 * inicio y el fin de los días del navegador. Las columnas `date` usan `dateRangeFilter`.
 */
export const instantRangeFilter = (filterKey: string): ColumnFilter => ({
  ...dateRangeFilter(filterKey),
  filterConfig: {
    component: "datepicker",
    datepickerProps: { selectionMode: "range", utcDayRange: true },
  },
});

/** Selección entre opciones fijas (`{ label, value }`). */
export const optionsFilter = (
  filterKey: string,
  placeholder: string,
  options: { label: string; value: string | number }[],
): ColumnFilter => ({
  filterKey,
  showFilterMenu: true,
  showFilterMatchModes: false,
  filter: { value: null, matchMode: FilterMatchMode.EQUALS },
  filterConfig: {
    component: "select",
    selectProps: { optionLabel: "label", optionValue: "value", placeholder, options },
  },
});

/** Valor mínimo sobre una columna numérica (montos, notas, pesos). */
export const minValueFilter = (placeholder: string, filterKey: string): ColumnFilter => ({
  filterKey,
  showFilterMenu: true,
  showFilterMatchModes: false,
  filter: { value: null, matchMode: FilterMatchMode.GREATER_THAN_OR_EQUAL_TO },
  filterConfig: { component: "input", inputProps: { placeholder } },
});

/** Sí / No sobre una columna 1/0. */
export const yesNoFilter = (filterKey: string, placeholder: string): ColumnFilter =>
  optionsFilter(filterKey, placeholder, [
    { label: "Sí", value: 1 },
    { label: "No", value: 0 },
  ]);
