<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import FavoriteCell from "@/modules/admin/components/ui/favorite-cell.vue";
import contactService from "../services/contact.service";
import type { Contact } from "../models/contact.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { optionsFilter, textFilter, yesNoFilter } from "@/modules/admin/utils/column-filters";
import { CONTACT_TYPE_OPTIONS } from "../constants/contact.constant";

const columns: GridUiColumnProps<Contact>[] = [
  {
    field: "description",
    header: "Descripción",
    sortable: true,
    ...textFilter("Descripción", "description"),
    type: "custom",
    render: (row: Contact) =>
      h(
        "span",
        { class: "text-adm-base font-semibold text-secondary-900" },
        row.description,
      ),
  },
  {
    field: "typeLabel",
    header: "Tipo",
    // `typeLabel` se calcula al mostrar: en el JSON solo existe `type`.
    ...optionsFilter("type", "Selecciona un tipo", CONTACT_TYPE_OPTIONS),
    sortable: true,
    sortField: "type",
    type: "custom",
    render: (row: Contact) =>
      h(StatusPill, { label: row.typeLabel, tone: "neutral", dot: false }),
  },
  {
    field: "value",
    header: "Valor",
    ...textFilter("Correo, teléfono o dirección", "value"),
    sortable: true,
  },
  {
    field: "isFavorite",
    header: "Destacado",
    ...yesNoFilter("isFavorite", "Destacado"),
    sortable: true,
    sortField: "isFavorite",
    type: "custom",
    render: (row: Contact) =>
      h(FavoriteCell, { favorite: row.isFavorite ? 1 : 0 }),
  },
];
</script>
<template>
  <!-- Recurso de landing: JSON en S3, sin status ni updated_at. -->
  <SectionList
    exportable
    :columns="columns"
    :services="{
      exportPath: contactService.exportPath,
      list: (params: unknown) => contactService.list(params),
      delete: (ids: (number | string)[]) => contactService.delete(ids),
    }"
    :show-status="false"
    :show-updated-at="false"
    title="Contactos"
    module="content/contacts"
  />
</template>
