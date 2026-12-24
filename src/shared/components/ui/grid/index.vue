<script setup lang="ts">
import ServiceState from "@/shared/components/ui/service-state/index.vue";
import { useServiceReload } from "@/shared/composables/useServiceStatus";
import { ref, computed, onMounted, provide } from "vue";
import DataTable from "primevue/datatable";
import Column from "primevue/column";
import GridUiColumn from "./column/index.vue";
import TableSkeleton from "@/modules/admin/components/ui/table-skeleton.vue";
import EmptyStateUi from "../empty-state/index.vue";
import AdmPagination from "@/modules/admin/components/ui/adm-pagination.vue";

import { type GridUiTableExpose, type GridUiTableProps, GridKey } from "./type";
import { buildFilterKeyMap } from "./utils/format";
import { useScrollHint } from "./composables/use-scroll-hint";
import { useGridState } from "./composables/use-grid-state";
import { useGridFetch } from "./composables/use-grid-fetch";
import { useFrozenColumns } from "./composables/use-frozen-columns";
import { useMediaQuery } from "@/shared/composables/useMediaQuery";
import { NARROW_SCREEN } from "./constants";
import { GRID_STATE_KEY } from "@/shared/constants/grid";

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
  stateKey: GRID_STATE_KEY,
});

// -------------------- ESTADO --------------------
const rowsSelected = ref<unknown>([]);
const data = ref(props.data ?? []);
const {
  order,
  pagination,
  filters,
  saveState,
  restoreState,
  resetToDefaults,
  syncPrevState,
  shouldRefresh,
} = useGridState(props);
const { frozen } = useFrozenColumns();
const isNarrow = useMediaQuery(NARROW_SCREEN);

/*
 * Anchos para el esqueleto: se derivan de las columnas reales para que las
 * barras caigan bajo su columna. La de selección va fija porque la dibuja el
 * propio DataTable y no está en `columns`.
 */
const skeletonColumns = computed<string[]>(() => [
  ...(props.selectionMode ? ["2.25rem"] : []),
  ...props.columns.map((column) =>
    column.field === "actions" ? "9.375rem" : "1fr",
  ),
]);

const filterKeyMap = computed(() => buildFilterKeyMap(props.columns));

// -------------------- FETCH --------------------
const { isLoading, error, refreshData, markRestored } = useGridFetch(props, {
  data,
  rowsSelected,
  order,
  pagination,
  filters,
  filterKeyMap,
  shouldRefresh,
  saveState,
  resetToDefaults,
});

/** Reintenta la carga tras un error. */
const retry = () => refreshData(true);
// Con la API caída, la tabla también se recupera sola.
useServiceReload(() => (error.value ? refreshData(true) : undefined));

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
  const restored = restoreState();
  markRestored(restored);
  if (restored) syncPrevState();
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
      :frozen="frozen.left"
      style="width: 2.25rem"
    />
    <!--
      La `key` incluye el índice: `field` no es único por sí solo (dos columnas
      de acciones lo comparten) y una key repetida hace que Vue reutilice los
      nodos equivocados al recargar, duplicando columnas en pantalla.
    -->
    <GridUiColumn
      v-for="(col, index) in columns"
      :col="col"
      :key="`${String(col.field)}-${index}-${frozen.left}-${frozen.right}-${isNarrow}`"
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
      <ServiceState
        v-else-if="error"
        title="No pudimos cargar los datos"
        @retry="retry"
      />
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
    v-if="!paginator && !!reload && !error"
    :loading="isLoading"
    :total="pagination.total"
    :page="pagination.page"
    :rows="pagination.limit"
    :rows-per-page-options="rowsPerPageOptions"
    @update:page="goToPage"
    @update:rows="changeRows"
  />
</template>

<style src="./grid.css"></style>
