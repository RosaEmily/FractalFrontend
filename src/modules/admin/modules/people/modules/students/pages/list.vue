<script setup lang="ts">
import { computed, h } from "vue";
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import SectionList from "@/modules/admin/components/Section/list.vue";
import AvatarCell from "@/modules/admin/components/ui/avatar-cell.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import FavoriteCell from "@/modules/admin/components/ui/favorite-cell.vue";
import studentService from "../services/student.service";
import type { Student } from "../models/student.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { CAREER_OPTIONS } from "@/modules/admin/constants/options";
import { yesNoFilter } from "@/modules/admin/utils/column-filters";

const columns: GridUiColumnProps<Student>[] = [
  {
    field: "full_name",
    header: "Nombre",
    // Columna virtual: el nombre vive en `users`; filtra por nombres.
    filterKey: "user.first_name",
    sortable: true,
    // Relación `user` del modelo: la API ordena por columnas de relaciones.
    sortField: "user.first_name",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    type: "custom",
    render: (row: Student) =>
      h(AvatarCell, { name: row.full_name, photo: row.photo_url }),
  },
  {
    field: "documentLabel",
    header: "Documento",
    filterKey: "document_number",
    sortable: true,
    sortField: "document_number",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    type: "custom",
    render: (row: Student) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-500" },
        row.documentLabel || "—",
      ),
  },
  {
    field: "career_name",
    header: "Carrera",
    filterKey: "career",
    sortable: true,
    sortField: "career",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        optionLabel: "label",
        optionValue: "value",
        placeholder: "Selecciona una carrera",
        options: CAREER_OPTIONS,
      },
    },
  },
  {
    field: "email",
    header: "Contacto",
    filterKey: "user.email",
    sortable: true,
    sortField: "user.email",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    // Correo y teléfono juntos, como en el diseño.
    type: "custom",
    render: (row: Student) =>
      h(StackedCell, {
        primary: row.email,
        secondary: row.phone,
        plain: true,
      }),
  },
  {
    field: "is_favorite",
    header: "Destacado",
    ...yesNoFilter("is_favorite", "Destacado"),
    sortable: true,
    sortField: "is_favorite",
    type: "custom",
    render: (row: Student) => h(FavoriteCell, { favorite: row.is_favorite }),
  },
];

// El alta crea un usuario: sin USERS_CREATE la API respondería 403.
const canCreateUser = computed(() => useUserStore().can("USERS_CREATE"));
</script>
<template>
  <!--
    ⚠️ `keys.identifier` es obligatorio acá: la clave es `public_id` (token
    cifrado), no `id` ni el DNI. Sin él, editar apuntaba a `/edit/undefined` y el toggle de estado
    mandaba `[undefined]` al servidor.
  -->
  <SectionList
    exportable
    :columns="columns"
    :services="{ exportPath: studentService.exportPath,
      list: (params: unknown) => studentService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        studentService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => studentService.delete(ids),
    }"
    :show-updated-at="false"
    :show-create="canCreateUser"
    import-route="students.import"
    title="Lista de estudiantes"
    module="people/students"
    :keys="{ identifier: 'public_id', status: 'status' }"
  />
</template>
