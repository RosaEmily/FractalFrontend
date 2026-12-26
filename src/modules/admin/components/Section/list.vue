<script setup lang="ts" generic="T">
import {
  ButtonCore,
  CardCore,
  GripUi,
  SplitButtonCore,
  ToolbarCore,
} from "@/shared/components";
import FrozenColumnsToggle from "@/modules/admin/components/ui/frozen-columns-toggle.vue";
import type { GridUiTableExpose } from "@/shared/components/type";
import { computed, ref, useTemplateRef } from "vue";
import { mdiPlus, mdiTrayArrowDown } from "@mdi/js";
import ExportDialog from "./export-dialog.vue";
import { useFileExport } from "@/shared/composables/useFileExport";
import { useRouter } from "vue-router";
import BulkBar from "@/modules/admin/components/ui/bulk-bar.vue";
import { useResourcePermissions } from "@/modules/admin/composables/useResourcePermissions";
import { useSectionBulkActions } from "@/modules/admin/composables/useSectionBulkActions";
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import { HeroCore } from "@/shared/components";
import { buildRowActions, buildSectionColumns } from "./list/columns";
import type { SectionListProps } from "./list/types";

const router = useRouter();

const props = withDefaults(defineProps<SectionListProps<T>>(), {
  keys: () => ({ identifier: "id", status: "status" }),
  showStatus: true,
  showDelete: true,
  showUpdatedAt: true,
  showCreate: true,
  showEdit: true,
});
/*
 * Las banderas `show*` dicen qué operaciones EXISTE el recurso; los permisos
 * dicen cuáles puede hacer este usuario. Un botón aparece solo si se cumplen
 * las dos: lo que la API no tiene ni lo que respondería 403 se ofrece.
 */
const { canCreate, canUpdate, canDelete } = useResourcePermissions();
const user = useUserStore();
const allowCreate = computed(() => props.showCreate && canCreate.value);
const allowEdit = computed(() => props.showEdit && canUpdate.value);
const allowStatus = computed(() => props.showStatus && canUpdate.value);
const allowDelete = computed(() => props.showDelete && canDelete.value);
/** Sin acción masiva permitida no se ofrece seleccionar filas. */
const hasBulkActions = computed(
  () =>
    (allowStatus.value && !!props.services.status) ||
    (allowDelete.value && !!props.services.delete) ||
    !!props.bulkActions?.length,
);
const allowImport = computed(
  () => Boolean(props.importRoute) && user.can("PEOPLE_IMPORTS_CREATE"),
);
const gripUiRefs = useTemplateRef<GridUiTableExpose>("gripUiRefs");

/*
 * La exportación repite la última consulta del grid (filtros, orden, búsqueda):
 * el archivo trae lo mismo que la pantalla, sin paginar y hasta el tope de filas
 * que fija la API.
 */
let lastParams: Record<string, unknown> = {};
/** Registros del último resultado (con filtros): sin datos no hay nada que exportar. */
const lastTotal = ref(0);
const totalOf = (result: unknown): number => {
  const r = result as
    { meta?: { total?: number }; items?: unknown[] } | unknown[] | null;
  if (Array.isArray(r)) return r.length;
  return r?.meta?.total ?? r?.items?.length ?? 0;
};
/*
 * Si todas las filas de la página están bloqueadas (roles del sistema), no
 * queda ninguna acción que mostrar: la columna "Acciones" se oculta en vez de
 * quedar vacía.
 */
const allLocked = ref(false);
const itemsOf = (result: unknown): unknown[] => {
  const r = result as { items?: unknown[] } | unknown[] | null;
  return Array.isArray(r) ? r : (r?.items ?? []);
};
const loadList = async (params: unknown) => {
  lastParams = (params ?? {}) as Record<string, unknown>;
  try {
    const result = await props.services.list(params);
    lastTotal.value = totalOf(result);
    const rows = itemsOf(result);
    allLocked.value =
      !!props.rowLocked &&
      rows.length > 0 &&
      rows.every((row) => props.rowLocked?.(row as never));
    return result;
  } catch (error) {
    lastTotal.value = 0;
    throw error;
  }
};
const { exporting, exportFile } = useFileExport();
const exportOpen = ref(false);
const runExport = async (payload: {
  format: "xlsx" | "csv";
  columns: string[] | null;
}) => {
  await exportFile(
    props.services.exportPath ?? "",
    props.services.exportParams?.(lastParams) ?? lastParams,
    payload.format,
    props.exportName ?? props.module.replace(/\//g, "-"),
    payload.columns,
  );
  exportOpen.value = false;
};
const allowExport = computed(
  () =>
    props.exportable === true &&
    !!props.services.exportPath &&
    lastTotal.value > 0,
);

const keys = computed(() => {
  return {
    identifier: props.keys?.identifier ?? "id",
    status: props.keys?.status ?? "status",
  };
});

// Computed: los permisos pueden cargarse o cambiar después del montaje.
const rowActions = computed(() =>
  buildRowActions(
    props,
    {
      allowCreate: allowCreate.value,
      allowEdit: allowEdit.value,
      allowStatus: allowStatus.value,
      allowDelete: allowDelete.value,
    },
    keys.value,
  ),
);
const newColumns = computed(() =>
  buildSectionColumns(props, allLocked.value ? [] : rowActions.value),
);

/**
 * Permite a la página recargar el listado tras una acción propia (por
 * ejemplo revocar una sesión, que no pasa por los servicios del CRUD).
 */
defineExpose({
  // `force`: recargar tras una acción es siempre un cambio real, y el guard
  // interno del grid solo mira orden y filtros — sin esto no se pedía nada.
  refresh: () => gripUiRefs.value?.refreshData(false, true),
  clearSelection: () => gripUiRefs.value?.clearSelection(),
});

const {
  selectedCount,
  actionsMassive,
  enableSelected,
  disableSelected,
  deleteSelected,
  runBulkAction,
  busy: bulkBusy,
} = useSectionBulkActions<T>({
  props,
  gripUiRefs,
  keys,
  allowStatus,
  allowDelete,
  allowImport,
});
</script>
<template>
  <CardCore>
    <GripUi
      ref="gripUiRefs"
      :reload="loadList"
      :columns="newColumns"
      :sort-field="sortField"
      :sort-order="sortOrder"
      :selection-mode="hasBulkActions ? 'multiple' : undefined"
      :data-key="keys.identifier"
      lazy
    >
      <template #empty-action>
        <ButtonCore
          v-if="allowCreate"
          class="!w-auto"
          label="Crear"
          @click="router.push(`/admin/${props.module}/create`)"
        />
      </template>
      <template #header>
        <ToolbarCore class="!p-0 !border-0">
          <template #start>
            <div class="flex flex-wrap items-baseline gap-3">
              <span
                class="font-display text-lg font-bold uppercase tracking-tight text-secondary-900"
                >{{ title }}</span
              >
            </div>
          </template>
          <template #end>
            <div
              class="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end"
            >
              <div class="hidden sm:block">
                <FrozenColumnsToggle />
              </div>
              <div class="flex items-center gap-2">
                <ButtonCore
                  v-if="allowExport"
                  class="adm-export-btn !w-auto"
                  label="Exportar"
                  aria-label="Exportar"
                  severity="secondary"
                  outlined
                  size="small"
                  @click="exportOpen = true"
                >
                  <template #icon>
                    <HeroCore :path="mdiTrayArrowDown" class="size-3.5" />
                  </template>
                </ButtonCore>
                <SplitButtonCore
                  v-if="allowCreate"
                  label="Crear"
                  severity="contrast"
                  @click="router.push(`/admin/${props.module}/create`)"
                  :model="actionsMassive"
                  auto-z-index
                >
                  <template #icon>
                    <HeroCore :path="mdiPlus" class="size-3.5" />
                  </template>
                  <!--
                Cada acción con su icono en cuadrito de color, como el
                `AdmMenuItem` del diseño. Deshabilitado = 40% de opacidad.
              -->
                  <template #item="{ item }">
                    <span v-if="item.header" class="adm-menu-header">
                      {{ item.label }}
                    </span>
                    <button
                      v-else
                      type="button"
                      class="adm-menu-item"
                      :class="[
                        `adm-menu-item--${item.tone ?? 'default'}`,
                        { 'adm-menu-item--disabled': item.disabled },
                      ]"
                      :disabled="!!item.disabled"
                    >
                      <span class="adm-menu-item__icon">
                        <HeroCore
                          v-if="item.icon"
                          :path="item.icon"
                          size="13"
                        />
                      </span>
                      <span>{{ item.label }}</span>
                    </button>
                  </template>
                </SplitButtonCore>
              </div>
            </div>
          </template>
        </ToolbarCore>
      </template>
    </GripUi>
  </CardCore>

  <ExportDialog
    v-if="allowExport"
    v-model="exportOpen"
    :path="services.exportPath ?? ''"
    :exporting="exporting"
    @export="runExport"
  />

  <!--
    Barra flotante del diseño. Va FUERA del CardCore: es `position: fixed`
    sobre el viewport, no parte de la tarjeta del listado.
  -->
  <BulkBar
    :count="selectedCount"
    :busy="bulkBusy"
    :show-status="allowStatus && !!services.status"
    :show-delete="allowDelete && !!services.delete"
    :actions="bulkActions"
    @action="runBulkAction"
    @enable="enableSelected"
    @disable="disableSelected"
    @delete="deleteSelected"
    @clear="gripUiRefs?.clearSelection()"
  />
</template>
