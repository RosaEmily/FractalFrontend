<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import tagService from "../services/tag.service";
import type { Tag } from "../models/tag.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { textFilter } from "@/modules/admin/utils/column-filters";

const columns: GridUiColumnProps<Tag>[] = [
  {
    field: "name",
    header: "Nombre",
    sortable: true,
    ...textFilter("Nombre", "name"),
    type: "custom",
    render: (row: Tag) =>
      h(
        "span",
        { class: "text-adm-base font-bold text-secondary-900" },
        row.name,
      ),
  },
  {
    field: "slug",
    header: "Slug",
    sortable: true,
    ...textFilter("Slug", "slug"),
    type: "custom",
    render: (row: Tag) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-500" },
        row.slug,
      ),
  },
  {
    field: "coursesCount",
    header: "Cursos",
    sortable: true,
    sortField: "courses_count",
    showFilterMenu: false,
    type: "custom",
    render: (row: Tag) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-900" },
        String(row.coursesCount),
      ),
  },
];
</script>
<template>
  <SectionList
    exportable
    :columns="columns"
    :services="{
      exportPath: tagService.exportPath,
      list: (params: unknown) => tagService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        tagService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => tagService.delete(ids),
    }"
    title="Etiquetas"
    module="catalog/tags"
  />
</template>
