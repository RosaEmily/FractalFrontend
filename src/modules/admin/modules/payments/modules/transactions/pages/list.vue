<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import transactionService from "../services/transaction.service";
import StatusCell from "../components/status-cell.vue";
import type { Transaction } from "../models/transaction.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { textFilter } from "@/modules/admin/utils/column-filters";

const STATUS_OPTIONS = [
  { label: "Pagado", value: "paid" },
  { label: "Pendiente", value: "pending" },
  { label: "Fallido", value: "failed" },
  { label: "Reembolsado", value: "refunded" },
];

const columns: GridUiColumnProps<Transaction>[] = [
  {
    field: "enrollmentId",
    header: "Matrícula",
    sortable: true,
    sortField: "enrollment_id",
    showFilterMenu: false,
    type: "custom",
    // El alumno arriba y el id como referencia: "#12" no dice de quién es el pago.
    render: (row: Transaction) =>
      h(StackedCell, {
        primary: row.studentName ?? `Matrícula #${row.enrollmentId}`,
        secondary: row.studentName ? `Matrícula #${row.enrollmentId}` : null,
        plain: true,
      }),
  },
  {
    field: "paymentMethodName",
    header: "Método",
    // Relación `paymentMethod` del modelo Transaction.
    filterKey: "paymentMethod.name",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
  },
  {
    // La clave del filtro viaja a la API tal cual: debe ser la columna real.
    field: "amount",
    header: "Monto",
    showFilterMenu: true,
    showFilterMatchModes: false,
    // Monto mínimo: es lo que se busca al revisar pagos grandes.
    filter: {
      value: null,
      matchMode: FilterMatchMode.GREATER_THAN_OR_EQUAL_TO,
    },
    filterConfig: {
      component: "input",
      inputProps: { placeholder: "Monto mínimo, ej. 100" },
    },
    type: "custom",
    render: (row: Transaction) =>
      h(
        "span",
        { class: "font-mono text-adm-md font-semibold text-secondary-900" },
        row.amountFormat,
      ),
  },
  {
    field: "gatewayId",
    header: "ID pasarela",
    ...textFilter("ID de la pasarela", "gateway_transaction_id"),
    type: "custom",
    render: (row: Transaction) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-400" },
        row.gatewayId ?? "—",
      ),
  },
  {
    field: "created_at",
    header: "Fecha",
    sortable: true,
    sortField: "created_at",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.BETWEEN },
    filterConfig: {
      component: "datepicker",
      datepickerProps: {
        maxDate: new Date(),
        selectionMode: "range",
        dayjsFormatValue: "YYYY-MM-DD HH:mm:ss",
        dateUtc: true,
        hourFormat: "12",
      },
    },
    type: "custom",
    render: (row: Transaction) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-500" },
        row.createdAtLabel,
      ),
  },
  {
    field: "status",
    header: "Estado",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        options: STATUS_OPTIONS,
        optionLabel: "label",
        optionValue: "value",
        placeholder: "Selecciona un estado",
      },
    },
    type: "custom",
    render: (row: Transaction) => h(StatusCell, { row }),
  },
];
</script>
<template>
  <!--
    Solo lectura: las transacciones las genera la pasarela de pago, así que
    no hay crear, editar, borrar ni cambio de estado.
  -->
  <SectionList
    exportable
    :columns="columns"
    :services="{ exportPath: transactionService.exportPath, list: (params: unknown) => transactionService.list(params) }"
    :show-status="false"
    :show-delete="false"
    :show-create="false"
    :show-edit="false"
    :show-updated-at="false"
    sort-field="created_at"
    :sort-order="-1"
    title="Transacciones"
    module="payments/transactions"
  />
</template>
