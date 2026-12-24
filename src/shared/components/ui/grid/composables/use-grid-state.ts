import { ref, reactive, type Ref } from "vue";
import { useRoute } from "vue-router";
import type { DataTableFilterMeta } from "primevue/datatable";
import type { GridUiTableProps } from "../type";
import {
  buildFiltersFromColumns,
  hasMatchModes,
  persistableFilters,
} from "../utils/format";
import { hasChanged } from "@/shared/utils/valid";
import { safeJsonStringify } from "@/shared/utils/safe-json";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GridProps = GridUiTableProps<any> &
  Required<Pick<GridUiTableProps<unknown>, "rows" | "totalRecords">>;

// Las fechas se serializan a ISO: se recuperan como Date para el datepicker.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const reviveDates = (_key: string, value: unknown) =>
  typeof value === "string" && ISO_DATE.test(value) ? new Date(value) : value;

/**
 * Estado del grid (orden, paginación, filtros) y su persistencia por ruta para
 * conservar página, límite, orden y filtros al volver de editar.
 */
export function useGridState(props: GridProps) {
  const route = useRoute() as ReturnType<typeof useRoute> | undefined;

  /*
   * El orden arranca con lo que declare el listado (`sortField`/`sortOrder`), no
   * en `undefined`: estos props existían en el tipo pero se ignoraban, así que
   * ninguna pantalla podía fijar su orden inicial y la API devolvía el que saliera
   * de la BD. Es lo que hacía ilegible la bitácora.
   */
  const order = ref<{
    sortField: string | undefined;
    sortOrder: number;
  }>({
    sortField: (props.sortField as string | undefined) ?? undefined,
    sortOrder: props.sortOrder ?? 1,
  });

  /*
   * `page` es BASE 1, que es lo que lee la API (`Shared/Helpers/Pagination.php`:
   * `skip(($page - 1) * $limit)`). Antes se mandaba `offset`, un parámetro que la
   * API **ignora**: cambiar de página no cambiaba los datos.
   *
   */
  const pagination = reactive({
    limit: props.rows,
    page: 1,
    total: props.totalRecords,
  });

  const filters = ref<DataTableFilterMeta | undefined>(
    buildFiltersFromColumns(props.columns),
  );

  const initialOrder = { ...order.value };

  const snapshot = () => ({
    order: { ...order.value },
    filters: safeJsonStringify(filters.value),
  });
  const prevState = ref(snapshot());

  const storageKey = (): string | null =>
    props.reload && route?.name
      ? `${props.stateKey}:${String(route.name)}`
      : null;

  const getStorage = (): Storage | null => {
    try {
      return props.stateStorage === "local" ? localStorage : sessionStorage;
    } catch {
      return null;
    }
  };

  const saveState = () => {
    const key = storageKey();
    if (!key) return;
    try {
      getStorage()?.setItem(
        key,
        JSON.stringify({
          page: pagination.page,
          limit: pagination.limit,
          sortField: order.value.sortField,
          sortOrder: order.value.sortOrder,
          // Sin texto libre: DNI/nombre/correo buscados no deben quedar en el navegador
          filters: persistableFilters(
            filters.value,
            props.columns.filter(hasMatchModes).map((col) => String(col.field)),
          ),
        }),
      );
    } catch {
      // almacenamiento lleno o bloqueado: no es crítico
    }
  };

  const clearState = () => {
    const key = storageKey();
    if (key) getStorage()?.removeItem(key);
  };

  /** Restaura el estado guardado; devuelve true si había algo que restaurar. */
  const restoreState = (): boolean => {
    const key = storageKey();
    if (!key) return false;
    try {
      const raw = getStorage()?.getItem(key);
      if (!raw) return false;
      const saved = JSON.parse(raw, reviveDates);
      if (typeof saved !== "object" || saved === null) return false;
      if (Number.isInteger(saved.page) && saved.page > 0)
        pagination.page = saved.page;
      if (Number.isInteger(saved.limit) && saved.limit > 0)
        pagination.limit = saved.limit;
      if (typeof saved.sortField === "string")
        order.value = {
          sortField: saved.sortField,
          sortOrder: saved.sortOrder === -1 ? -1 : 1,
        };
      // Solo filtros de columnas que siguen existiendo
      const current = filters.value ?? {};
      for (const field in saved.filters ?? {}) {
        if (field in current) current[field] = saved.filters[field];
      }
      filters.value = { ...current };
      return true;
    } catch {
      clearState();
      return false;
    }
  };

  /** Vuelve a orden, página y filtros de fábrica (estado restaurado inválido). */
  const resetToDefaults = () => {
    clearState();
    pagination.page = 1;
    pagination.limit = props.rows;
    order.value = { ...initialOrder };
    filters.value = buildFiltersFromColumns(props.columns);
    prevState.value = snapshot();
  };

  /** Fija el estado actual como referencia para `shouldRefresh`. */
  const syncPrevState = () => {
    prevState.value = snapshot();
  };

  const shouldRefresh = (): boolean => {
    const changed = hasChanged(prevState.value, {
      order: order.value,
      filters: safeJsonStringify(filters.value),
    });
    if (changed) syncPrevState();
    return changed;
  };

  return {
    order: order as Ref<typeof order.value>,
    pagination,
    filters,
    saveState,
    restoreState,
    resetToDefaults,
    syncPrevState,
    shouldRefresh,
  };
}
