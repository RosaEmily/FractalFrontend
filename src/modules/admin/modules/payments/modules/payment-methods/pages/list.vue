<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import paymentMethodService from "../services/payment-method.service";
import { PAYMENT_METHOD_TYPE_LABEL } from "../constants/payment-method.constant";
import type { PaymentMethod } from "../models/payment-method.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { minValueFilter, optionsFilter, textFilter } from "@/modules/admin/utils/column-filters";

const columns: GridUiColumnProps<PaymentMethod>[] = [
  {
    field: "name",
    header: "Nombre",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    type: "custom",
    render: (row: PaymentMethod) =>
      h(
        "span",
        { class: "text-adm-base font-bold text-secondary-900" },
        row.name,
      ),
  },
  {
    field: "description",
    header: "Descripción",
    ...textFilter("Descripción", "description"),
    sortable: true,
  },
  {
    field: "type",
    header: "Tipo",
    sortable: true,
    ...optionsFilter("type", "Selecciona el tipo", Object.entries(PAYMENT_METHOD_TYPE_LABEL).map(([value, label]) => ({ label, value }))),
    type: "custom",
    render: (row: PaymentMethod) => h("span", PAYMENT_METHOD_TYPE_LABEL[row.type] ?? row.type),
  },
  {
    field: "sort_order",
    header: "Orden",
    sortable: true,
    ...minValueFilter("Orden mínimo, ej. 1", "sort_order"),
    style: "width: 6.25rem",
  },
];
</script>
<template>
  <SectionList
    exportable
    :columns="columns"
    :services="{ exportPath: paymentMethodService.exportPath,
      list: (params: unknown) => paymentMethodService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        paymentMethodService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => paymentMethodService.delete(ids),
    }"
    :keys="{ identifier: 'id', status: 'active' }"
    title="Métodos de pago"
    module="payments/payment-methods"
  />
</template>
