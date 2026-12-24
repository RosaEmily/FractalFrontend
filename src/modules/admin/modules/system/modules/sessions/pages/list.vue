<script setup lang="ts">
import { computed, h, ref } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import { ButtonCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import { useConfirmStore } from "@/shared/stores/useConfirmStore";
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import sessionService from "../services/session.service";
import type { SystemSession } from "../models/session.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import {
  instantRangeFilter,
  optionsFilter,
  textFilter,
} from "@/modules/admin/utils/column-filters";

const listRef = ref<{ refresh?: () => void } | null>(null);
const revoking = ref<number | null>(null);
// Revocar es un permiso aparte de ver: sin él la columna no se ofrece.
const canRevoke = computed(() => useUserStore().can("SESSIONS_REVOKE"));

/**
 * La API revoca de a una sesión (sin bulk-delete), y rechaza cerrar la
 * sesión con la que se está operando.
 */
const onRevoke = (row: SystemSession) => {
  const confirmStore = useConfirmStore();
  confirmStore.confirmDelete({
    header: "Revocar sesión",
    message: `¿Seguro que quieres cerrar la sesión de ${row.userName}?`,
    accept: async () => {
      revoking.value = row.id;
      const toastStore = useToastStore();
      const { status, error } = await safeRequest(
        () => sessionService.revoke(row.id),
        { showAlert: false },
      );
      revoking.value = null;

      if (status && !error) {
        toastStore.showToastSuccess({ detail: "Sesión cerrada correctamente" });
        listRef.value?.refresh?.();
        return;
      }
      toastStore.showToastError({ detail: error?.message });
    },
  });
};

// Valores de `AuthZone` en la API.
const ZONE_OPTIONS = [
  { label: "Panel", value: "admin" },
  { label: "Aula", value: "classroom" },
];

const columns: GridUiColumnProps<SystemSession>[] = [
  {
    field: "userName",
    header: "Usuario",
    ...textFilter("Nombre del usuario", "user.first_name"),
    sortable: true,
    sortField: "user.first_name",
    type: "custom",
    render: (row: SystemSession) =>
      h(StackedCell, { primary: row.userName, secondary: row.userEmail }),
  },
  {
    field: "roles",
    header: "Rol y zona",
    ...optionsFilter("zone", "Zona", ZONE_OPTIONS),
    sortable: true,
    sortField: "zone",
    type: "custom",
    /*
     * En un listado de sesiones de TODOS los usuarios, no distinguir la de un
     * admin de la de un alumno era una pérdida real. La zona acompaña al rol:
     * un mismo usuario puede tener panel y aula abiertos a la vez.
     */
    render: (row: SystemSession) =>
      h("div", { class: "flex flex-wrap items-center gap-1.5" }, [
        ...row.roles.map((role) =>
          h(StatusPill, { key: role, label: role, tone: "neutral", dot: false }),
        ),
        h(StatusPill, {
          label: row.zoneLabel,
          tone: row.zoneLabel === "Aula" ? "info" : "neutral",
          dot: false,
        }),
      ]),
  },
  {
    field: "device",
    header: "Dispositivo",
    ...textFilter("Dispositivo", "device_info"),
    sortable: true,
    sortField: "device_type",
  },
  {
    field: "location",
    header: "Ubicación",
    ...textFilter("Ubicación", "geo_location"),
    sortable: true,
    sortField: "geo_location",
  },
  {
    field: "ipAddress",
    header: "IP",
    ...textFilter("Dirección IP", "ip_address"),
    sortable: true,
    sortField: "ip_address",
    type: "custom",
    render: (row: SystemSession) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-500" },
        row.ipAddress,
      ),
  },
  {
    field: "expiresAt",
    header: "Expira",
    ...instantRangeFilter("expires_at"),
    sortable: true,
    sortField: "expires_at",
    type: "custom",
    render: (row: SystemSession) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-500" },
        row.expiresAt,
      ),
  },
  ...(canRevoke.value
    ? [
    {
      field: "actions" as const,
      header: "Acciones",
      showFilterMenu: false,
      type: "custom" as const,
      render: (row: SystemSession) =>
        h(ButtonCore, {
          class: "!w-auto",
          severity: "danger",
          outlined: true,
          size: "small",
          label: "Revocar",
          loading: revoking.value === row.id,
          onClick: () => onRevoke(row),
        }),
    },
      ]
    : []),
];
</script>
<template>
  <!--
    Sesiones de todos los usuarios. Solo lectura salvo el revocar, que va
    como acción propia porque la API no expone bulk-delete.
  -->
  <SectionList
    ref="listRef"
    :columns="columns"
    :services="{ list: (params: unknown) => sessionService.list(params) }"
    :show-status="false"
    :show-delete="false"
    :show-create="false"
    :show-updated-at="false"
    title="Sesiones activas"
    module="system/sessions"
  />
</template>
