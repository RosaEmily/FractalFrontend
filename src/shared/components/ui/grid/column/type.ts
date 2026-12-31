import type { ColumnProps } from "primevue/column";
import type { Component } from "vue";
import type { ButtonCoreProps } from "@/shared/components/core/buttons/type";
import type {
  DataTableFilterMetaData,
  DataTableOperatorFilterMetaData,
} from "primevue/datatable";
import type { InputTextCoreProps } from "@/shared/components/core/input/text/type";
import type { SelectCoreProps } from "@/shared/components/core/select/type";
import type { DatePickerCoreProps } from "@/shared/components/core/datepicker/type";
import type { MultiSelectCoreProps } from "@/shared/components/core/multiselect/type";

export interface GridUiColumnProps<T> {
  columnKey?: ColumnProps["columnKey"];
  sortField?: ColumnProps["sortField"];
  filterField?: ColumnProps["filterField"];
  dataType?: ColumnProps["dataType"];
  sortable?: ColumnProps["sortable"];
  header?: ColumnProps["header"];
  footer?: ColumnProps["footer"];
  style?: ColumnProps["style"];
  class?: ColumnProps["class"];
  headerStyle?: ColumnProps["headerStyle"];
  headerClass?: ColumnProps["headerClass"];
  bodyStyle?: ColumnProps["bodyStyle"];
  bodyClass?: ColumnProps["bodyClass"];
  footerStyle?: ColumnProps["footerStyle"];
  footerClass?: ColumnProps["footerClass"];
  showFilterMenu?: ColumnProps["showFilterMenu"];
  showFilterOperator?: ColumnProps["showFilterOperator"];
  showClearButton?: ColumnProps["showClearButton"];
  showApplyButton?: ColumnProps["showApplyButton"];
  showFilterMatchModes?: ColumnProps["showFilterMatchModes"];
  showAddButton?: ColumnProps["showAddButton"];
  filterMatchModeOptions?: ColumnProps["filterMatchModeOptions"];
  maxConstraints?: ColumnProps["maxConstraints"];
  excludeGlobalFilter?: ColumnProps["excludeGlobalFilter"];
  filterHeaderStyle?: ColumnProps["filterHeaderStyle"];
  filterHeaderClass?: ColumnProps["filterHeaderClass"];
  filterMenuStyle?: ColumnProps["filterMenuStyle"];
  filterMenuClass?: ColumnProps["filterMenuClass"];
  selectionMode?: ColumnProps["selectionMode"];
  expander?: ColumnProps["expander"];
  colspan?: ColumnProps["colspan"];
  rowspan?: ColumnProps["rowspan"];
  rowReorder?: ColumnProps["rowReorder"];
  rowReorderIcon?: ColumnProps["rowReorderIcon"];
  reorderableColumn?: ColumnProps["reorderableColumn"];
  rowEditor?: ColumnProps["rowEditor"];
  frozen?: ColumnProps["frozen"];
  alignFrozen?: ColumnProps["alignFrozen"];
  exportable?: ColumnProps["exportable"];
  exportHeader?: ColumnProps["exportHeader"];
  exportFooter?: ColumnProps["exportFooter"];
  filterMatchMode?: ColumnProps["filterMatchMode"];
  hidden?: ColumnProps["hidden"];
  dt?: ColumnProps["dt"];
  pt?: ColumnProps["pt"];
  ptOptions?: ColumnProps["ptOptions"];
  unstyled?: ColumnProps["unstyled"];

  field: keyof T | "updated_at" | "status" | "actions";
  /**
   * Clave que se manda a la API al filtrar, si difiere de `field` (columnas
   * virtuales: `roles` → `roles.id`). El orden sigue usando `sortField`/`field`.
   */
  filterKey?: string;
  type?: "currency" | "number" | "date" | "image" | "url" | "custom" | "state";

  /** --- CUSTOM RENDER --- */
  render?: (row: T) => Component;

  /** --- FORMATO PARA MONEDAS --- */
  currency?: {
    key?: keyof T;
    symbol?: string; // símbolo (si no viene → “S/”)
    position?: "left" | "right"; // lado del símbolo (por defecto left)
    formatOptions?: Intl.NumberFormatOptions; // extra para formatNumber
  };

  /** --- FORMATO PARA NUMBER --- */
  number?: {
    formatOptions?: Intl.NumberFormatOptions;
  };

  /** --- FORMATO PARA URLS --- */
  url?: {
    hrefKey?: keyof T; // nombre del key que contiene la URL
    textKey?: keyof T; // texto a mostrar
    fallbackText?: string; // si no viene textKey → usar URL
    target?: "_blank" | "_self" | "_parent" | "_top"; // target del enlace
  };

  /** --- FORMATO PARA FECHAS --- */
  date?: {
    format?: string; // ejemplo "DD/MM/YY - h:mm A"
  };

  keyToRender?: string;
  keySeparator?: string;
  displaySeparator?: string;
  /** Columnas tipo array: chips visibles antes de agrupar el resto en "+N". */
  maxVisible?: number;
  /**
   * Estilo de los chips de array. `accent` (naranja) para los cursos de una
   * línea; `neutral` (gris con borde) para etiquetas, como en el diseño.
   */
  chipTone?: "accent" | "neutral";
  /** Numera los chips (1. 2. 3.) cuando el orden es parte del dato. */
  chipNumbered?: boolean;
  /**
   * Columnas tipo image. Por defecto la imagen se ajusta completa (contain)
   * dentro de una altura fija; `cover` recorta y solo conviene en avatares
   * o logos cuadrados.
   */
  image?: {
    fit?: "contain" | "cover";
    /** Clases de tamaño del <img>, ej. "h-10 w-auto max-w-32". */
    class?: string;
    /** Imagen a mostrar si la fila no tiene una o no carga. */
    fallback?: string;
  };
  actions?: Action[];
  filter?: Filter;
  filterConfig?: FilterConfig;
}

export type Filter =
  string | DataTableFilterMetaData | DataTableOperatorFilterMetaData;

export interface FilterConfig {
  component: "input" | "datepicker" | "select" | "multiselect";
  inputProps?: InputTextCoreProps;
  selectProps?: SelectCoreProps;
  datepickerProps?: DatePickerCoreProps;
  multiselectProps?: MultiSelectCoreProps;
}

export interface Action {
  type: "redirect" | "button" | "delete" | "state" | "edit";
  icon?: string;
  /** Texto del tooltip y del `aria-label`; por defecto sale del tipo. */
  label?: string;
  redirect?: string;
  params?: string | string[];
  handler?: (ids: (number | string)[], state?: 0 | 1) => unknown;
  columnKey?: string;
  columnKeyId?: string;
  buttonProps?: ButtonCoreProps;
  /** Oculta la acción en las filas donde devuelve true (p. ej. un registro bloqueado). */
  hideWhen?: (row: Record<string, number | string>) => boolean;
}
