import type { GridUiColumnProps } from "@/shared/components/type";
import type { Action } from "@/shared/components/ui/grid/column/type";
import { FilterMatchMode } from "@primevue/core";
import { mdiContentCopy } from "@mdi/js";
import type { SectionListProps } from "./types";

export interface SectionListFlags {
  allowCreate?: boolean;
  allowEdit: boolean;
  allowStatus: boolean;
  allowDelete: boolean;
}

export const buildUpdatedAtColumn = <T>(): GridUiColumnProps<T> => ({
  style: "width: 11.875rem",
  field: "updated_at",
  header: "Fecha de actualización",
  type: "date",
  sortable: true,
  showFilterMenu: true,
  showFilterMatchModes: false,
  filter: { value: null, matchMode: FilterMatchMode.BETWEEN },
  filterConfig: {
    component: "datepicker",
    datepickerProps: {
      maxDate: new Date(),
      selectionMode: "range",
      dayjsFormatValue: "YYYY-MM-DD HH:mm:ss",
      dateUtc: true,
      hourFormat: "12",
    },
  },
});

/** `statusKey`: columna real del estado (`active` en métodos de pago, `status` en el resto). */
export const buildStatusColumn = <T>(statusKey = "status"): GridUiColumnProps<T> => ({
  // Ancho fijo como en el diseño (130px): sin él las columnas se reparten el
  // sobrante y una píldora de estado acaba ocupando un tercio de la tabla.
  style: "width: 8.125rem",
  field: "status",
  header: "Estado",
  type: "state",
  sortable: true,
  sortField: statusKey,
  filterKey: statusKey,
  showFilterMenu: true,
  showFilterMatchModes: false,
  filter: { value: null, matchMode: FilterMatchMode.EQUALS },
  filterConfig: {
    component: "select",
    selectProps: {
      options: [
        { value: 0, name: "Deshabilitado" },
        { value: 1, name: "Habilitado" },
      ],
      optionLabel: "name",
      optionValue: "value",
      placeholder: "Ingrese estado",
    },
  },
});

export const buildRowActions = <T>(
  props: SectionListProps<T>,
  flags: SectionListFlags,
  keys: { identifier: string; status: string },
): Action[] => [
  ...(props.extraActions ?? []),
  ...(flags.allowEdit
    ? ([
        {
          type: "edit" as const,
          /*
           * El placeholder lleva la MISMA clave que identifica la fila: con
           * `{id}` fijo, un recurso cuya PK es otra (instructores y estudiantes
           * van por `document_number`) generaba el enlace literal `/edit/{id}`,
           * porque `buildRedirectPath` solo reemplaza el parámetro que recibe.
           */
          redirect: `/admin/${props.module}/edit/{${keys.identifier}}`,
          params: keys.identifier,
          columnKeyId: keys.identifier,
          hideWhen: props.rowLocked,
        },
      ] as Action[])
    : []),
  ...(flags.allowCreate && props.duplicable
    ? ([
        {
          type: "redirect" as const,
          label: "Duplicar",
          icon: mdiContentCopy,
          redirect: `/admin/${props.module}/create?from={${keys.identifier}}`,
          params: keys.identifier,
          columnKeyId: keys.identifier,
        },
      ] as Action[])
    : []),
  ...(flags.allowStatus && props.services.status
    ? ([
        {
          type: "state" as const,
          handler: (ids: (number | string)[], state?: 0 | 1) =>
            props.services.status?.(ids, state ?? 1) ?? Promise.resolve(null),
          columnKeyId: keys.identifier,
          columnKey: keys.status,
          hideWhen: props.rowLocked,
        },
      ] as Action[])
    : []),
  ...(flags.allowDelete && props.services.delete
    ? ([
        {
          type: "delete" as const,
          handler: (ids: (number | string)[]) =>
            props.services.delete?.(ids) ?? Promise.resolve(null),
          columnKeyId: keys.identifier,
          hideWhen: props.rowLocked,
        },
      ] as Action[])
    : []),
];

/*
 * La página puede traer su propia columna de acciones (Sesiones pinta un botón
 * "Revocar", que la API expone de a una y no encaja en el CRUD genérico). En
 * ese caso NO se agrega la genérica: dos columnas con `field: "actions"` le dan
 * a Vue la misma `key` en el `v-for` del grid, y al recargar el listado
 * reutiliza los nodos mal y las acciones aparecen repetidas en pantalla.
 *
 * Y si no queda ninguna acción que mostrar (un listado de solo lectura), la
 * columna tampoco se agrega: sería una cabecera "Acciones" siempre vacía.
 *
 * ⚠️ La columna de acciones va SIEMPRE al final, sea propia o genérica.
 *
 * Antes las columnas de la página se volcaban enteras al principio, así que una
 * página con acciones propias (Programas) las pintaba ANTES de Estado y el
 * orden del diseño —Estado penúltimo, Acciones último— se rompía solo en esos
 * listados. Se saca de `props.columns` y se reinserta al final.
 */
export const buildSectionColumns = <T>(
  props: SectionListProps<T>,
  rowActions: Action[],
): GridUiColumnProps<T>[] => {
  const ownActionsColumn = props.columns.find((col) => col.field === "actions");
  return [
    ...props.columns.filter((col) => col.field !== "actions"),
    ...(props.showUpdatedAt ? [buildUpdatedAtColumn<T>()] : []),
    ...(props.showStatus ? [buildStatusColumn<T>(props.keys?.status)] : []),
    ...(ownActionsColumn
      ? [ownActionsColumn]
      : rowActions.length
        ? [
            {
              // 150px fijos, como en el diseño: es la columna más a la derecha y
              // sin ancho se quedaba con todo el espacio sobrante.
              style: "width: 9.375rem",
              field: "actions",
              header: "Acciones",
              actions: rowActions,
            } as GridUiColumnProps<T>,
          ]
        : []),
  ];
};
