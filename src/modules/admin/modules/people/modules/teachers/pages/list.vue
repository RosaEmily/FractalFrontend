<script setup lang="ts">
import { computed, h } from "vue";
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import { useResourcePermissions } from "@/modules/admin/composables/useResourcePermissions";
import { useBulkFeature } from "@/modules/admin/composables/useBulkFeature";
import SectionList from "@/modules/admin/components/Section/list.vue";
import AvatarCell from "@/modules/admin/components/ui/avatar-cell.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import FavoriteCell from "@/modules/admin/components/ui/favorite-cell.vue";
import teacherService from "../services/teacher.service";
import type { Teacher } from "../models/teacher.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { yesNoFilter } from "@/modules/admin/utils/column-filters";

const columns: GridUiColumnProps<Teacher>[] = [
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
    // Avatar con iniciales dentro de la celda, como en el diseño.
    type: "custom",
    render: (row: Teacher) =>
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
    render: (row: Teacher) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-500" },
        row.documentLabel || "—",
      ),
  },
  {
    field: "specialty",
    header: "Especialidad",
    filterKey: "specialty",
    sortable: true,
    sortField: "specialty",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
  },
  {
    field: "email",
    header: "Contacto",
    filterKey: "user.email",
    sortable: true,
    sortField: "user.email",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    // Correo y teléfono en una sola celda, como en el diseño.
    type: "custom",
    render: (row: Teacher) =>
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
    render: (row: Teacher) => h(FavoriteCell, { favorite: row.is_favorite }),
  },
];

// El alta crea un usuario: sin USERS_CREATE la API respondería 403.
const canCreateUser = computed(() => useUserStore().can("USERS_CREATE"));

const { canUpdate } = useResourcePermissions();
const { actions: featureActions } = useBulkFeature<Teacher>((ids, _rows, featured) =>
  teacherService.favorite(ids, featured),
);
</script>
<template>
  <!--
    Sin ruta de creación: la API expone teachers con `except: ['create']`;
    un instructor nace al registrar un usuario con rol TEACHER.
  -->
  <!--
    ⚠️ `keys.identifier` es obligatorio acá: la clave es `public_id` (token
    cifrado), no `id` ni el DNI. Sin él, editar apuntaba a `/edit/undefined` y
    el toggle de estado mandaba `[undefined]` al servidor.
  -->
  <SectionList
    ref="listRef"
    exportable
    :bulk-actions="canUpdate ? featureActions : undefined"
    :columns="columns"
    :services="{ exportPath: teacherService.exportPath,
      list: (params: unknown) => teacherService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        teacherService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => teacherService.delete(ids),
    }"
    :show-updated-at="false"
    :show-create="canCreateUser"
    import-route="teachers.import"
    title="Lista de instructores"
    module="people/teachers"
    :keys="{ identifier: 'public_id', status: 'status' }"
  />
</template>
