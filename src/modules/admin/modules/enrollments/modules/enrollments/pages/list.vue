<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import PaymentCell from "../components/payment-cell.vue";
import courseService from "@/modules/admin/modules/catalog/modules/courses/services/course.service";
import enrollmentService from "../services/enrollment.service";
import type { Enrollment } from "../models/enrollment.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { loadActiveOffers } from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import { instantRangeFilter } from "@/modules/admin/utils/column-filters";

/** Mismos estados que `Payment::STATUS` de la API. */
const PAYMENT_STATUS_OPTIONS = [
  { value: "pending", label: "Pendiente" },
  { value: "paid", label: "Pagado" },
  { value: "failed", label: "Fallido" },
  { value: "cancelled", label: "Cancelado" },
];

const columns: GridUiColumnProps<Enrollment>[] = [
  {
    /*
     * El id de la matrícula es como se la identifica fuera del panel: es lo que
     * ve el alumno en su cuenta y lo que se cita al preguntar por un pago. Sin
     * él, dos matrículas del mismo alumno en la misma fecha eran
     * indistinguibles en el listado.
     */
    field: "id",
    header: "Matrícula",
    sortable: true,
    style: "width: 7.5rem",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    type: "custom",
    render: (row: Enrollment) =>
      h(
        "span",
        { class: "font-mono text-adm-sm font-bold text-primary-600" },
        `#${row.id}`,
      ),
  },
  {
    field: "studentName",
    header: "Estudiante",
    // El nombre vive en `users`: la API ordena por la relación (subconsulta).
    sortable: true,
    sortField: "student.user.first_name",
    // Relaciones enrollment → student → user; `studentName` no es columna.
    filterKey: "student.user.first_name",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    type: "custom",
    render: (row: Enrollment) =>
      h(StackedCell, { primary: row.studentName, secondary: row.studentId }),
  },
  {
    /*
     * El programa va ANTES que los cursos: es el contexto que los explica —
     * dos matrículas con el mismo curso pueden ser de ofertas distintas, y sin
     * esta columna había que abrir el detalle para saberlo.
     *
     * Filtra por `items.offer_id` y ordena por el nombre del programa; como la
     * celda usa `render`, el `field` no afecta lo que se pinta.
     */
    field: "offerNames",
    filterKey: "items.offer_id",
    header: "Programa",
    sortable: true,
    sortField: "items.offer.name",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        filter: true,
        optionLabel: "name",
        optionValue: "id",
        placeholder: "Selecciona un programa",
        service: loadActiveOffers,
        autoLoad: true,
      },
    },
    type: "custom",
    render: (row: Enrollment) =>
      h(
        "div",
        { class: "flex flex-col gap-0.5 text-adm-sm text-secondary-900" },
        row.offerNames.map((name) => h("span", name)),
      ),
  },
  {
    field: "courseNames",
    // Son los cursos de los programas comprados ("Ítems" no decía qué eran).
    header: "Cursos",
    sortable: true,
    sortField: "items.offer.offerCourses.course.name",
    // La API baja por relaciones anidadas: matrícula → programa → curso.
    filterKey: "items.offer.offerCourses.course_id",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.IN },
    filterConfig: {
      component: "multiselect",
      multiselectProps: {
        filter: true,
        optionLabel: "name",
        optionValue: "id",
        placeholder: "Selecciona uno o varios cursos",
        service: () => courseService.all(),
        autoLoad: true,
      },
    },
    // Cursos de la matrícula, sin truncar.
    maxVisible: 99,
  },
  {
    field: "enrollmentDate",
    header: "Fecha",
    ...instantRangeFilter("enrollment_date"),
    sortable: true,
    sortField: "enrollment_date",
    type: "custom",
    render: (row: Enrollment) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-500" },
        row.enrollmentDate,
      ),
  },
  {
    field: "amountFormat",
    header: "Total",
    // La columna real es `total_amount`; `amountFormat` es texto con símbolo.
    filterKey: "total_amount",
    sortable: true,
    sortField: "total_amount",
    showFilterMenu: true,
    showFilterMatchModes: false,
    // Monto mínimo: lo que se busca al revisar compras grandes.
    filter: {
      value: null,
      matchMode: FilterMatchMode.GREATER_THAN_OR_EQUAL_TO,
    },
    filterConfig: {
      component: "input",
      inputProps: { placeholder: "Total mínimo, ej. 100" },
    },
    type: "custom",
    render: (row: Enrollment) =>
      h(
        "span",
        { class: "font-mono text-adm-md font-semibold text-secondary-900" },
        row.amountFormat,
      ),
  },
  {
    field: "paymentStatus",
    filterKey: "payment_status",
    header: "Pago",
    sortable: true,
    sortField: "payment_status",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        optionLabel: "label",
        optionValue: "value",
        placeholder: "Selecciona el estado de pago",
        options: PAYMENT_STATUS_OPTIONS,
      },
    },
    type: "custom",
    render: (row: Enrollment) => h(PaymentCell, { row }),
  },
];
</script>
<template>
  <!--
    Solo lectura: `store` de la API está restringido a STUDENT porque
    matricula al usuario del token, y no expone update.

    `module` es el PATH real de la ruta: el router monta este grupo bajo
    `academic`, no `enrollments`.
  -->
  <SectionList
    exportable
    :columns="columns"
    :services="{ exportPath: enrollmentService.exportPath, list: (params: unknown) => enrollmentService.list(params) }"
    :show-status="false"
    :show-delete="false"
    :show-create="false"
    :show-edit="false"
    :show-updated-at="false"
    title="Lista de matrículas"
    module="academic/enrollments"
  />
</template>
