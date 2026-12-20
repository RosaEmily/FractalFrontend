<script setup lang="ts">
import SectionList from "@/modules/admin/components/Section/list.vue";
import roleService from "../services/role.service";
import permissionService from "../../permissions/services/permission.service";
import type { Role } from "../models/role.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";

const columns: GridUiColumnProps<Role>[] = [
  {
    field: "name",
    header: "Nombre",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.STARTS_WITH },
  },
  {
    field: "description",
    header: "Descripción",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.STARTS_WITH },
  },
  {
    field: "permissions",
    header: "Permisos",
    sortable: true,
    sortField: "permissions.description",
    // `permissions.id` sería ambiguo con el pivote role_permissions: se califica por tabla.
    filterKey: "permissions.permissions.id",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.IN },
    filterConfig: {
      component: "multiselect",
      multiselectProps: {
        filter: true,
        optionLabel: "description",
        optionValue: "id",
        placeholder: "Ingrese permisos",
        service: () => permissionService.all(),
        autoLoad: true,
      },
    },
  },
];
</script>
<template>
  <SectionList
    exportable
    :columns="columns"
    :services="{
      exportPath: roleService.exportPath,
      list: (params: unknown) => roleService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        roleService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => roleService.delete(ids),
    }"
    :row-locked="(role: Role) => role.isSystem"
    title="Lista de roles"
    module="security/roles"
  />
</template>
