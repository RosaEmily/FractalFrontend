<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import offerService from "../services/offer.service";
import courseService from "@/modules/admin/modules/catalog/modules/courses/services/course.service";
import learningPathService from "@/modules/admin/modules/catalog/modules/learning-paths/services/learning-path.service";
import type { Offer, OfferPhase } from "../models/offer.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { mdiCalendarClockOutline, mdiCalendarEditOutline } from "@mdi/js";
import { dateRangeFilter, minValueFilter } from "@/modules/admin/utils/column-filters";
import { OFFER_TYPE_OPTIONS } from "../constants/offer.constant";

/** Tono de la píldora del estado calculado. */
const PHASE_TONE: Record<
  OfferPhase,
  "success" | "info" | "warning" | "neutral"
> = {
  open: "success",
  running: "info",
  upcoming: "warning",
  closed: "neutral",
  finished: "neutral",
};

const columns: GridUiColumnProps<Offer>[] = [
  {
    field: "name",
    header: "Programa",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.STARTS_WITH },
    // El prefijo va como segunda línea, no como columna propia.
    type: "custom",
    render: (row: Offer) =>
      h(StackedCell, { primary: row.name, secondary: row.prefix }),
  },
  {
    field: "typeLabel",
    // `typeLabel` es texto calculado: la columna real es `type`.
    filterKey: "type",
    header: "Tipo",
    sortable: true,
    sortField: "type",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        optionLabel: "label",
        optionValue: "value",
        placeholder: "Seleccione el tipo",
        options: OFFER_TYPE_OPTIONS,
      },
    },
    type: "custom",
    render: (row: Offer) =>
      h(StatusPill, {
        label: row.typeLabel,
        // `soft` / `paper` del diseño: acento para Línea, neutro para Curso.
        tone: row.type === "learning_path" ? "accent" : "neutral",
        dot: false,
      }),
  },
  {
    // Se filtra con la lista de líneas de carrera, no con texto libre.
    field: "learningPathName",
    filterKey: "learning_path_id",
    header: "Línea de carrera",
    sortable: true,
    sortField: "learningPath.name",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        filter: true,
        optionLabel: "name",
        optionValue: "id",
        placeholder: "Selecciona una línea de carrera",
        service: () => learningPathService.all({ status: 1 }),
        autoLoad: true,
      },
    },
    type: "custom",
    render: (row: Offer) =>
      h(
        "span",
        { class: "text-adm-sm text-secondary-500" },
        row.learningPathName ?? "—",
      ),
  },
  {
    // Incluye las líneas que contienen el curso: sus cursos son los de la oferta.
    field: "courseNames" as never,
    filterKey: "offerCourses.course_id",
    header: "Curso",
    sortable: true,
    sortField: "offerCourses.course.name",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        filter: true,
        optionLabel: "name",
        optionValue: "id",
        placeholder: "Selecciona un curso",
        service: () => courseService.all({ status: 1 }),
        autoLoad: true,
      },
    },
    type: "custom",
    render: (row: Offer) =>
      h(
        "span",
        { class: "text-adm-sm text-secondary-500" },
        row.courseItems.length ? row.courseItems.map((c) => c.name).join(", ") : "—",
      ),
  },
  {
    field: "enrollmentRange",
    header: "Matrícula",
    // Ordena por el inicio de la matrícula, la fecha de inicio que sí es columna.
    sortable: true,
    sortField: "enrollment_start_date",
    ...dateRangeFilter("enrollment_start_date"),
    type: "custom",
    render: (row: Offer) =>
      h(
        "span",
        { class: "text-adm-sm text-secondary-500" },
        row.enrollmentRange,
      ),
  },
  {
    /*
     * Solo informativo: la API la calcula con las fechas (`phase`), no es una
     * columna, así que no se puede filtrar ni ordenar.
     */
    // Columna virtual: no existe en el modelo.
    field: "phase" as never,
    header: "Fase",
    showFilterMenu: false,
    type: "custom",
    render: (row: Offer) =>
      h(StatusPill, {
        label: row.phaseLabel,
        tone: PHASE_TONE[row.phase],
      }),
  },
  {
    field: "seats",
    header: "Cupo",
    // El texto es "ocupados/total": se ordena por alumnos matriculados.
    sortable: true,
    sortField: "enrolled_students_count",
    ...minValueFilter("Mínimo de matriculados, ej. 5", "enrolled_students_count"),
    type: "custom",
    render: (row: Offer) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-900" },
        row.seats,
      ),
  },
  {
    field: "price",
    header: "Precio",
    sortable: true,
    ...minValueFilter("Precio mínimo, ej. 100", "price"),
    type: "custom",
    render: (row: Offer) =>
      h(
        "span",
        { class: "font-mono text-adm-md font-semibold text-secondary-900" },
        row.price ?? "—",
      ),
  },
  /*
   * Columna de acciones PROPIA para sumar las dos de sesiones a las genéricas.
   * `SectionList` detecta que la página ya trae `field: "actions"` y no agrega
   * la suya: dos columnas con el mismo `field` repiten los botones al recargar.
   *
   * Son DOS acciones distintas y no una: el calendario responde "¿qué tiene
   * este programa?" y la gestión "¿qué le falta?". Mezclarlas obligaría a
   * entrar a un formulario para consultar.
   */
  {
    style: "width: 11.875rem",
    field: "actions",
    header: "Acciones",
    actions: [
      {
        type: "redirect",
        // Calendario con reloj: sesiones programadas con fecha y hora, que es
        // justo lo que muestra la pantalla destino. El ojo genérico no decía
        // de qué se veía el detalle.
        icon: mdiCalendarClockOutline,
        redirect: "/admin/catalog/offers/{id}/sessions",
        params: "id",
        columnKeyId: "id",
        /*
         * Sin `buttonProps`: hereda el botón circular del sistema, igual que
         * editar y eliminar. Con `text`/`secondary` salía plano y gris,
         * desalineado del resto de la columna.
         */
      },
      {
        type: "redirect",
        // Calendario con lápiz: crear y actualizar las sesiones del programa.
        icon: mdiCalendarEditOutline,
        redirect: "/admin/catalog/offers/{id}/sessions/manage",
        params: "id",
        columnKeyId: "id",
      },
      {
        type: "edit",
        redirect: "/admin/catalog/offers/edit/{id}",
        params: "id",
        columnKeyId: "id",
      },
      {
        type: "state",
        handler: (ids: (number | string)[], state?: 0 | 1) =>
          offerService.status(ids, state ?? 1),
        columnKeyId: "id",
        columnKey: "status",
      },
      {
        type: "delete",
        handler: (ids: (number | string)[]) => offerService.delete(ids),
        columnKeyId: "id",
      },
    ],
  },
];
</script>
<template>
  <SectionList
    exportable
    :columns="columns"
    :services="{ exportPath: offerService.exportPath,
      list: (params: unknown) => offerService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        offerService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => offerService.delete(ids),
    }"
    :show-updated-at="false"
    title="Lista de programas"
    module="catalog/offers"
  />
</template>
