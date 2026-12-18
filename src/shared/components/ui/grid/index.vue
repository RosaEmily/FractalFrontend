<script setup lang="ts">
import { ref, reactive, computed, onMounted, provide } from "vue";
import { useRoute } from "vue-router";
import DataTable, { type DataTableFilterMeta } from "primevue/datatable";
import Column from "primevue/column";
import GridUiColumn from "./column/index.vue";
import TableSkeleton from "@/modules/admin/components/ui/table-skeleton.vue";
import EmptyStateUi from "../empty-state/index.vue";
import AdmPagination from "@/modules/admin/components/ui/adm-pagination.vue";

import { type GridUiTableExpose, type GridUiTableProps, GridKey } from "./type";
import ButtonCore from "@/shared/components/core/buttons/index.vue";
import { useToastStore } from "@/shared/stores/useToastStore";
import {
  buildFiltersFromColumns,
  buildFilterKeyMap,
  primeToApiFilters,
} from "./utils/format";
import { useScrollHint } from "./composables/use-scroll-hint";
import { hasChanged } from "@/shared/utils/valid";
import { safeJsonStringify } from "@/shared/utils/safe-json";

// -------------------- PROPS --------------------
// Los tipos genéricos de PrimeVue (`dataKey`, `columns`) colapsan a `any`; con
// un tipo concreto el contrato de las listas genéricas (Section/list.vue) no compila.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const props = withDefaults(defineProps<GridUiTableProps<any>>(), {
  data: () => [],
  paginator: false,
  rowsPerPageOptions: () => [5, 10, 20, 50],
  paginatorTemplate:
    "RowsPerPageDropdown FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink",
  currentPageReportTemplate:
    "Mostrando del {first} al {last} de {totalRecords} registros",
  dataKey: "id",
  totalRecords: 0,
  rows: 10,
  removableSort: true,
  filterDisplay: "menu",
  stateStorage: "session",
  stateKey: "dt-fractal",
});

// -------------------- ESTADO --------------------
const rowsSelected = ref<unknown>([]);
const data = ref(props.data ?? []);
const isLoading = ref(false);
// La última carga falló (no cuenta la cancelación por una petición nueva).
const error = ref(false);
const toastStore = useToastStore();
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

/*
 * Anchos para el esqueleto: se derivan de las columnas reales para que las
 * barras caigan bajo su columna. La de selección va fija porque la dibuja el
 * propio DataTable y no está en `columns`.
 */
const skeletonColumns = computed<string[]>(() => [
  ...(props.selectionMode ? ["36px"] : []),
  ...props.columns.map((column) =>
    column.field === "actions" ? "150px" : "1fr",
  ),
]);

const filterKeyMap = computed(() => buildFilterKeyMap(props.columns));

// -------------------- PERSISTENCIA --------------------
// Se guarda por ruta para conservar página, límite, orden y filtros al volver de editar.
const initialOrder = { ...order.value };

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

// Las fechas se serializan a ISO: se recuperan como Date para el datepicker.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const reviveDates = (_key: string, value: unknown) =>
  typeof value === "string" && ISO_DATE.test(value) ? new Date(value) : value;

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
        filters: filters.value,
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
  prevState.value = {
    order: { ...order.value },
    filters: safeJsonStringify(filters.value),
  };
};

const prevState = ref({
  order: { ...order.value },
  filters: safeJsonStringify(filters.value),
});

// -------------------- FETCH --------------------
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
const refreshData = async (init: boolean = false, force: boolean = false) => {
  if (!props.reload || (!init && !force && !shouldRefresh())) return;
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
        filters: primeToApiFilters(filters.value, filterKeyMap.value),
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
    }
    restored = false;
    saveState();
  } catch (e) {
    // `null` = ApiRequest abortó esta petición por una nueva: no es un error.
    if (e === null) return;
    // Una carga vieja que falla tarde no debe borrar los datos de la nueva.
    if (requestId !== requestSeq) return;
    console.error(e);
    error.value = true;
    data.value = [];
    // Un estado restaurado puede ser el causante (filtro inválido): se descarta.
    if (restored) {
      restored = false;
      resetToDefaults();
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

/** Reintenta la carga tras un error. */
const retry = () => refreshData(true);

const shouldRefresh = (): boolean => {
  const changed = hasChanged(prevState.value, {
    order: order.value,
    filters: safeJsonStringify(filters.value),
  });
  if (changed) {
    prevState.value = {
      order: { ...order.value },
      filters: safeJsonStringify(filters.value),
    };
  }
  return changed;
};

// -------------------- PAGINACIÓN --------------------
/** Cambio de página: `AdmPagination` ya emite la página en base 1. */
const goToPage = async (page: number) => {
  pagination.page = page;
  await refreshData(false, true);
};

/**
 * Cambio de tamaño de página: vuelve a la página 1.
 *
 * La página 3 de 10 en 10 no tiene equivalente al pasar a 50 en 50, y
 * quedarse ahí puede caer fuera del total y devolver una tabla vacía.
 */
const changeRows = async (rows: number) => {
  pagination.limit = rows;
  pagination.page = 1;
  await refreshData(false, true);
};

/**
 * Ordenar o filtrar vuelve a la página 1.
 *
 * Quedarse en la página 5 tras filtrar puede caer fuera del nuevo total y
 * mostrar una tabla vacía con el paginador diciendo que hay registros. El
 * guard de `shouldRefresh()` sigue mandando aquí: si PrimeVue emite el evento
 * sin que orden ni filtros cambiaran, no se pide nada.
 */
const resetPageAndRefresh = async () => {
  // Si venía de otra página hay que pedir datos aunque orden y filtros no cambien:
  // el paginador diría "página 1" con las filas de la N.
  const wasElsewhere = pagination.page !== 1;
  pagination.page = 1;
  await refreshData(false, wasElsewhere);
};

const tableRef = ref<{ $el: HTMLElement } | null>(null);
const { setupScrollHint, updateScrollHint } = useScrollHint(tableRef);

onMounted(async () => {
  setupScrollHint();
  restored = restoreState();
  if (restored) {
    prevState.value = {
      order: { ...order.value },
      filters: safeJsonStringify(filters.value),
    };
  }
  await refreshData(true);
  updateScrollHint();
});

const setLoading = (value: boolean) => {
  isLoading.value = value;
};
// -------------------- PROVIDE --------------------
provide(GridKey, {
  setLoading,
  refreshData,
});

// -------------------- EXPOSE --------------------
/** Limpia la selección sin recargar (la X de la barra de acciones masivas). */
const clearSelection = () => {
  rowsSelected.value = [];
};

defineExpose<GridUiTableExpose>({
  refreshData,
  rowsSelected,
  clearSelection,
});
</script>

<template>
  <DataTable
    ref="tableRef"
    v-model:selection="rowsSelected"
    v-model:sortField="order.sortField"
    v-model:sortOrder="order.sortOrder"
    v-model:filters="filters"
    :value="data"
    :dataKey="dataKey"
    :loading="isLoading"
    :selectionMode="selectionMode"
    showGridlines
    scrollable
    rowHover
    stripedRows
    :paginator="!paginator && !reload"
    :rows="pagination.limit"
    :paginatorTemplate="paginatorTemplate"
    :currentPageReportTemplate="currentPageReportTemplate"
    :rowsPerPageOptions="rowsPerPageOptions"
    :removableSort="removableSort"
    :lazy="lazy"
    :filterDisplay="filterDisplay"
    @sort="resetPageAndRefresh"
    @filter="resetPageAndRefresh"
    class="fractal-basic-table"
  >
    <template #header v-if="$slots['header']">
      <slot name="header" />
    </template>

    <!-- COLUMNAS -->
    <!-- 36px como en el diseño: es un checkbox, no una columna de datos. -->
    <Column
      v-if="selectionMode"
      :selectionMode="selectionMode"
      :exportable="false"
      style="width: 36px"
    />
    <!--
      La `key` incluye el índice: `field` no es único por sí solo (dos columnas
      de acciones lo comparten) y una key repetida hace que Vue reutilice los
      nodos equivocados al recargar, duplicando columnas en pantalla.
    -->
    <GridUiColumn
      v-for="(col, index) in columns"
      :col="col"
      :key="`${String(col.field)}-${index}`"
    />

    <!--
      EMPTY STATE

      PrimeVue usa este slot también MIENTRAS carga, así que sin distinguir los
      dos casos la tabla decía "No se encontraron registros" antes de que la
      respuesta llegara — afirmando que no hay datos sin saberlo todavía.

      Durante la carga se muestra el esqueleto: la forma de lo que va a llegar,
      para que el ojo sepa dónde mirar y la tabla no salte de alto al llenarse.
    -->
    <template #empty>
      <TableSkeleton v-if="isLoading" :columns="skeletonColumns" />
      <EmptyStateUi
        v-else-if="error"
        title="No pudimos cargar los datos"
        description="Ocurrió un problema al obtener los registros."
      >
        <ButtonCore label="Reintentar" class="!w-auto" @click="retry" />
      </EmptyStateUi>
      <EmptyStateUi
        v-else
        title="No se encontraron registros"
        description="Prueba con otra búsqueda o ajusta los filtros."
      >
        <slot name="empty-action" />
      </EmptyStateUi>
    </template>
  </DataTable>

  <!--
    Paginación propia (`AdmPagination` del diseño): el `Paginator` de PrimeVue
    no arma los números de página con elipsis ni el contador `1–10 de 47`.
  -->
  <AdmPagination
    v-if="!paginator && !!reload"
    :total="pagination.total"
    :page="pagination.page"
    :rows="pagination.limit"
    :rows-per-page-options="rowsPerPageOptions"
    @update:page="goToPage"
    @update:rows="changeRows"
  />
</template>

<style src="./grid.css"></style>
