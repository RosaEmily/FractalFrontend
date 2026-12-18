<script setup lang="ts" generic="T">
import { inject } from "vue";

import { GridKey, type GridUiColumnProps } from "@/shared/components/type";
import ButtonCore from "@/shared/components/core/buttons/index.vue";
import HeroCore from "@/shared/components/core/hero/index.vue";
import ToggleCore from "@/shared/components/core/toggle/index.vue";

import { useToastStore } from "@/shared/stores/useToastStore";
import { useConfirmStore } from "@/shared/stores/useConfirmStore";

import { mdiTrashCanOutline, mdiPencil } from "@mdi/js";
import { RouterLink } from "vue-router";
import { buildRedirectPath } from "../../utils/replace";
import type { Action } from "../type";
import { safeRequest } from "@/shared/utils/request";

const gridKey = inject(GridKey);

const toastStore = useToastStore();
const confirmStore = useConfirmStore();

const props = withDefaults(
  defineProps<{
    col: GridUiColumnProps<T>;
    data: Record<string, number | string>;
  }>(),
  {},
);

const emit = defineEmits<{ stateChange: [key: string, value: string] }>();

const normalizeAction = (action: Action): Action => {
  /*
   * ⚠️ `columnKeyId` es el DEFAULT, no un valor fijo: antes se escribía después
   * de `...action` y pisaba lo que declarara el listado. Los recursos cuya PK no
   * es `id` —instructores y estudiantes van por `document_number`— acababan
   * leyendo `data["id"]`, que no existe: el enlace de editar quedaba en
   * `/edit/undefined`, y el toggle de estado y el borrado mandaban `[undefined]`.
   */
  const base = {
    columnKeyId: "id",
    ...action,
  };
  const configByType: Record<string, Partial<Action>> = {
    edit: {
      icon: action.icon ?? mdiPencil,
      // El parámetro de la URL es la misma clave que identifica la fila.
      params: action.params ?? base.columnKeyId,
    },
    delete: {
      icon: action.icon ?? mdiTrashCanOutline,
      buttonProps: {
        severity: "danger",
      },
    },
    state: {
      columnKey: "status",
    },
  };
  return {
    ...base,
    ...(configByType[action.type] ?? {}),
  };
};

/** Los botones son solo ícono: sin etiqueta, un lector de pantalla no sabe qué hacen. */
const ACTION_LABELS: Record<string, string> = {
  edit: "Editar",
  delete: "Eliminar",
  state: "Cambiar estado",
  redirect: "Abrir",
};
const actionLabel = (action: Action) =>
  action.label ?? ACTION_LABELS[action.type] ?? "Acción";

const getRedirectHref = (action: Action) => {
  const { redirect = "", params = null } = action;
  return buildRedirectPath(redirect, props.data, params);
};

const onChangeState = async (action: Action, state?: string | boolean) => {
  if (state == undefined) return;

  const { columnKey = "status", columnKeyId = "id" } = action;

  gridKey?.setLoading(true);

  const ids = [props.data[columnKeyId]] as (number | string)[];
  const normalizedState = state === "1" || state === true ? 1 : 0;

  const { status, error } = await safeRequest(() => {
    if (!action?.handler) {
      return Promise.resolve(null);
    }
    return Promise.resolve(action.handler(ids, normalizedState));
  });

  if (status && !error) {
    emit("stateChange", columnKey, String(normalizedState));
    if (normalizedState === 1) {
      toastStore.showToastSuccess({
        summary: "Actualización de estado",
        detail: "El registro fue habilitado correctamente.",
      });
    } else {
      toastStore.showToastError({
        summary: "Actualización de estado",
        detail: "El registro fue deshabilitado.",
      });
    }
  }

  gridKey?.setLoading(false);
};

const onClick = async (action: Action) => {
  const { columnKeyId = "id" } = action;
  const ids = [props.data[columnKeyId]] as (number | string)[];
  if (action.type == "delete") {
    confirmStore.confirmDelete({
      accept: async () => {
        const { status, error } = await safeRequest(() => {
          if (!action?.handler) {
            return Promise.resolve(null);
          }
          return Promise.resolve(action.handler(ids));
        });
        if (status && !error) {
          toastStore.showToastError({
            summary: "Eliminación",
            detail: "El registro fue eliminado correctamente.",
          });
          // Forzado: la fila ya no existe en el servidor, pero orden y filtros
          // siguen iguales y el guard interno bloquearía el refetch.
          gridKey?.refreshData(false, true);
        }
      },
    });
  } else {
    action?.handler?.(ids);
  }
};
</script>
<template>
  <!--
    `justify-center` + `w-full`: las acciones van CENTRADAS en su columna
    (pedido de Sandro, sep 2026 — el diseño usaba `flex-end`). Sin el `w-full`
    el div se encoge al contenido y la justificación no tiene efecto.
  -->
  <div class="flex w-full gap-2 items-center justify-center">
    <template v-for="(rawAction, index) in col.actions" :key="index">
      <template v-if="!rawAction.hideWhen?.(data)">
        <ButtonCore
          v-if="rawAction.type == 'delete' || rawAction.type == 'button'"
          v-bind="normalizeAction(rawAction).buttonProps"
          :aria-label="actionLabel(normalizeAction(rawAction))"
          v-tooltip.top="actionLabel(normalizeAction(rawAction))"
          @click="onClick(normalizeAction(rawAction))"
          class="!p-1"
        >
          <template #icon v-if="normalizeAction(rawAction).icon">
            <HeroCore :path="normalizeAction(rawAction).icon" size="20" />
          </template>
        </ButtonCore>
        <ButtonCore
          v-if="rawAction.type == 'redirect' || rawAction.type == 'edit'"
          v-bind="normalizeAction(rawAction).buttonProps"
          :aria-label="actionLabel(normalizeAction(rawAction))"
          v-tooltip.top="actionLabel(normalizeAction(rawAction))"
          :to="getRedirectHref(normalizeAction(rawAction))"
          :as="RouterLink"
          class="!p-1"
        >
          <template #icon v-if="normalizeAction(rawAction).icon">
            <HeroCore :path="normalizeAction(rawAction).icon" size="20" />
          </template>
        </ButtonCore>
        <ToggleCore
          v-if="rawAction.type == 'state'"
          :model-value="
            String(data[normalizeAction(rawAction).columnKey ?? 'status'])
          "
          @update:model-value="
            onChangeState(normalizeAction(rawAction), $event)
          "
          :aria-label="actionLabel(normalizeAction(rawAction))"
          :true-value="'1'"
          :false-value="'0'"
        />
      </template>
    </template>
  </div>
</template>
