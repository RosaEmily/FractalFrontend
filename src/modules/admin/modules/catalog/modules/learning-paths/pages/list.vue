<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import learningPathService from "../services/learning-path.service";
import courseService from "../../courses/services/course.service";
import type { LearningPath } from "../models/learning-path.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { minValueFilter } from "@/modules/admin/utils/column-filters";

const placeholder = new URL("@/assets/course/placeholder.jpg", import.meta.url).href;

const columns: GridUiColumnProps<LearningPath>[] = [
  {
    field: "imageUrl",
    header: "Imagen",
    type: "image",
    showFilterMenu: false,
    image: { fit: "cover", class: "h-11 w-18 min-w-18 rounded-adm-sm", fallback: placeholder },
  },
  {
    field: "name",
    header: "Línea de carrera",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.STARTS_WITH },
    // La descripción va como segunda línea, no como columna propia.
    type: "custom",
    render: (row: LearningPath) =>
      h(StackedCell, {
        primary: row.name,
        secondary: row.description,
        mono: false,
      }),
  },
  {
    field: "courses",
    header: "Cursos (en orden)",
    // `courses.id` sería ambiguo con el pivote learning_path_courses: se califica por tabla.
    filterKey: "courses.courses.id",
    sortable: true,
    sortField: "courses.name",
    showFilterMenu: true,
    showFilterMatchModes: false,
    // El número comunica el orden de desbloqueo; se muestran todos.
    chipNumbered: true,
    maxVisible: 99,
    filter: { value: null, matchMode: FilterMatchMode.IN },
    filterConfig: {
      component: "multiselect",
      multiselectProps: {
        filter: true,
        optionLabel: "name",
        optionValue: "id",
        placeholder: "Ingrese cursos",
        service: () => courseService.all(),
        autoLoad: true,
      },
    },
  },
  {
    field: "price",
    header: "Precio",
    sortable: true,
    ...minValueFilter("Precio mínimo, ej. 100", "price"),
    type: "custom",
    render: (row: LearningPath) =>
      h(
        "span",
        { class: "font-mono text-adm-md font-semibold text-secondary-900" },
        row.price ?? "—",
      ),
  },
];
</script>
<template>
  <SectionList
    exportable
    :columns="columns"
    :services="{ exportPath: learningPathService.exportPath,
      list: (params: unknown) => learningPathService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        learningPathService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => learningPathService.delete(ids),
    }"
    :show-updated-at="false"
    title="Lista de líneas de carrera"
    module="catalog/learning-paths"
  />
</template>
