import { ref, type Ref } from "vue";
import type { DataTableFilterMeta } from "primevue/datatable";
import type { GridUiTableProps } from "../type";
import { primeToApiFilters } from "../utils/format";
import { useToastStore } from "@/shared/stores/useToastStore";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GridProps = GridUiTableProps<any>;

interface GridFetchContext {
  data: Ref<readonly unknown[]>;
  rowsSelected: Ref<unknown>;
  order: Ref<{ sortField: string | undefined; sortOrder: number }>;
  pagination: { limit: number; page: number; total: number };
  filters: Ref<DataTableFilterMeta | undefined>;
  filterKeyMap: Ref<Record<string, string>>;
  shouldRefresh: () => boolean;
  saveState: () => void;
  resetToDefaults: () => void;
}

/** Carga de datos del grid: peticiones, estado de carga/error y retroceso de página. */
export function useGridFetch(props: GridProps, ctx: GridFetchContext) {
  const { data, rowsSelected, order, pagination, filters } = ctx;
  // Arranca cargando si hay fuente de datos: el primer pintado no debe decir "sin registros".
  const isLoading = ref(!!props.reload);
  // La última carga falló (no cuenta la cancelación por una petición nueva).
  const error = ref(false);
  const toastStore = useToastStore();

  /*
   * `force` salta el guard de `shouldRefresh()`.
   *
   * Ese guard compara orden y filtros para evitar refetches duplicados de
   * PrimeVue, pero NO mira la paginación: al cambiar de página nada cambiaba
   * para él, devolvía `false` y la petición no salía nunca. Paginar es siempre
   * un cambio real, así que pide los datos sin preguntar.
   */
  let requestSeq = 0;
  let restored = false;
  const markRestored = (value: boolean) => {
    restored = value;
  };

  const refreshData = async (init: boolean = false, force: boolean = false) => {
    if (!props.reload || (!init && !force && !ctx.shouldRefresh())) return;
    const requestId = ++requestSeq;
    isLoading.value = true;
    error.value = false;
    try {
      const params: unknown[] = [
        { limit: pagination.limit, page: pagination.page },
      ];
      if (order.value.sortField) {
        params.push({
          order: `${order.value.sortField}:${order.value.sortOrder == 1 ? "asc" : "desc"}`,
        });
      }
      if (filters.value) {
        params.push({
          filters: primeToApiFilters(filters.value, ctx.filterKeyMap.value),
        });
      }
      if (props.argsFunction?.length) params.push(...props.argsFunction);
      const response = await props.reload(Object.assign({}, ...params));
      // Respuesta de una petición ya superada por otra más reciente
      if (requestId !== requestSeq) return;
      data.value = response.items;
      pagination.total = response.meta.total;
      rowsSelected.value = [];

      /*
       * Si la página pedida quedó fuera de rango —borrar los últimos registros
       * de la última página, o filtrar hasta reducir el total— la API devuelve
       * una lista vacía con `total > 0`: tabla en blanco y paginador diciendo
       * que hay registros. Se retrocede a la última página real y se repite.
       */
      const lastPage = Math.max(
        1,
        Math.ceil(pagination.total / pagination.limit),
      );
      if (pagination.page > lastPage) {
        pagination.page = lastPage;
        // El `finally` de esta llamada apaga el loading; la recursiva lo vuelve
        // a encender de inmediato, así que no hay parpadeo.
        await refreshData(false, true);
        // La recursiva ya gestionó su propio fallo: no se guarda un estado que no cargó.
        if (error.value) return;
      }
      restored = false;
      ctx.saveState();
    } catch (e) {
      // `null` = ApiRequest abortó esta petición por una nueva: no es un error.
      if (e === null) return;
      // Una carga vieja que falla tarde no debe borrar los datos de la nueva.
      if (requestId !== requestSeq) return;
      console.error(e);
      error.value = true;
      data.value = [];
      pagination.total = 0;
      // Un estado restaurado puede ser el causante (filtro inválido): se descarta.
      if (restored) {
        restored = false;
        ctx.resetToDefaults();
      }
      toastStore.showToastError({
        summary: "No pudimos cargar los datos",
        detail: "Revisa tu conexión e inténtalo de nuevo.",
      });
    } finally {
      // Solo la petición más reciente apaga el loading.
      if (requestId === requestSeq) isLoading.value = false;
    }
  };

  return { isLoading, error, refreshData, markRestored };
}
