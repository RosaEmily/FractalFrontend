<script setup lang="ts">
import SectionList from "@/modules/admin/components/Section/list.vue";
import kpiService from "../services/kpi.service";
import type { Kpi } from "../models/kpi.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { textFilter } from "@/modules/admin/utils/column-filters";

const columns: GridUiColumnProps<Kpi>[] = [
  {
    field: "description",
    header: "Descripción",
    sortable: true,
    ...textFilter("Descripción", "description"),
  },
  {
    field: "number",
    header: "Número",
    sortable: true,
    showFilterMenu: true,
    showFilterMatchModes: false,
    // Número mínimo: el JSON compara numéricamente.
    filter: { value: null, matchMode: FilterMatchMode.GREATER_THAN_OR_EQUAL_TO },
    filterConfig: { component: "input", inputProps: { placeholder: "Número mínimo, ej. 100" } },
  },
  {
    field: "format",
    header: "Formato",
    sortable: true,
    ...textFilter("Formato, ej. {n}%", "format"),
  },
  {
    field: "preview",
    header: "Vista previa",
    showFilterMenu: false,
  },
];
</script>
<template>
  <!--
    Los recursos de landing viven en un JSON en S3: no tienen updated_at ni
    update-status. El borrado sí existe, vía bulk-delete.
  -->
  <SectionList
    exportable
    :columns="columns"
    :services="{
      exportPath: kpiService.exportPath,
      list: (params: unknown) => kpiService.list(params),
      delete: (ids: (number | string)[]) => kpiService.delete(ids),
    }"
    :show-status="false"
    :show-updated-at="false"
    title="KPIs del home"
    module="content/kpis"
  />
</template>
