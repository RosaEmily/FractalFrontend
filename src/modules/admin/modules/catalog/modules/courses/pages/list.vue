<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import courseService from "../services/course.service";
import tagService from "../../tags/services/tag.service";
import type { Course } from "../models/course.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { minValueFilter } from "@/modules/admin/utils/column-filters";

const placeholder = new URL("@/assets/course/placeholder.jpg", import.meta.url).href;

const columns: GridUiColumnProps<Course>[] = [
  {
    field: "imageUrl",
    header: "Imagen",
    type: "image",
    showFilterMenu: false,
    image: { fit: "cover", class: "h-11 w-18 min-w-18 rounded-adm-sm", fallback: placeholder },
  },
  {
    field: "name",
    header: "Curso",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.STARTS_WITH },
    type: "custom",
    render: (row: Course) =>
      h("span", { class: "text-adm-base font-bold text-secondary-900" }, row.name),
  },
  {
    field: "description",
    header: "Descripción",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
  },
  {
    field: "tags",
    header: "Etiquetas",
    // `tags.id` sería ambiguo con el pivote course_tags: se califica por tabla.
    filterKey: "tags.tags.id",
    sortable: true,
    sortField: "tags.name",
    showFilterMenu: true,
    showFilterMatchModes: false,
    // El diseño usa chip neutro para etiquetas y muestra todas.
    chipTone: "neutral",
    maxVisible: 99,
    filter: { value: null, matchMode: FilterMatchMode.IN },
    filterConfig: {
      component: "multiselect",
      multiselectProps: {
        filter: true,
        optionLabel: "name",
        optionValue: "id",
        placeholder: "Ingrese tags",
        service: () => tagService.all(),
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
    render: (row: Course) =>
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
    :services="{ exportPath: courseService.exportPath,
      list: (params: unknown) => courseService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        courseService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => courseService.delete(ids),
    }"
    :show-updated-at="false"
    duplicable
    title="Lista de cursos"
    module="catalog/courses"
  />
</template>
