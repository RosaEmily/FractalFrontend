<script setup lang="ts" generic="T">
import {
  ButtonCore,
  CardCore,
  GripUi,
  SplitButtonCore,
  ToolbarCore,
} from "@/shared/components";
import type { GridUiTableExpose } from "@/shared/components/type";
import { computed, useTemplateRef } from "vue";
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
    (allowDelete.value && !!props.services.delete),
);
const allowImport = computed(
  () => Boolean(props.importRoute) && user.can("PEOPLE_IMPORTS_CREATE"),
);
const gripUiRefs = useTemplateRef<GridUiTableExpose>("gripUiRefs");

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
  buildSectionColumns(props, rowActions.value),
);

/**
 * Permite a la página recargar el listado tras una acción propia (por
 * ejemplo revocar una sesión, que no pasa por los servicios del CRUD).
 */
defineExpose({
  // `force`: recargar tras una acción es siempre un cambio real, y el guard
  // interno del grid solo mira orden y filtros — sin esto no se pedía nada.
  refresh: () => gripUiRefs.value?.refreshData(false, true),
});

const {
  selectedCount,
  actionsMassive,
  enableSelected,
  disableSelected,
  deleteSelected,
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
      :reload="(params: unknown) => services.list(params)"
      :columns="newColumns"
      :sort-field="sortField"
      :sort-order="sortOrder"
      :selection-mode="hasBulkActions ? 'multiple' : undefined"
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
            <SplitButtonCore
              v-if="allowCreate"
              label="Crear"
              severity="contrast"
              @click="router.push(`/admin/${props.module}/create`)"
              :model="actionsMassive"
              auto-z-index
            >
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
                    <HeroCore v-if="item.icon" :path="item.icon" size="13" />
                  </span>
                  <span>{{ item.label }}</span>
                </button>
              </template>
            </SplitButtonCore>
          </template>
        </ToolbarCore>
      </template>
    </GripUi>
  </CardCore>

  <!--
    Barra flotante del diseño. Va FUERA del CardCore: es `position: fixed`
    sobre el viewport, no parte de la tarjeta del listado.
  -->
  <BulkBar
    :count="selectedCount"
    :show-status="allowStatus && !!services.status"
    :show-delete="allowDelete && !!services.delete"
    @enable="enableSelected"
    @disable="disableSelected"
    @delete="deleteSelected"
    @clear="gripUiRefs?.clearSelection()"
  />
</template>
