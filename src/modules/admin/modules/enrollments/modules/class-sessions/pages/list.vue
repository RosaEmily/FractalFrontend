<script setup lang="ts">
import { safeWebUrl } from "@/shared/utils/safe-url";
import { h } from "vue";
import dayjs from "dayjs";
import { limaToViewer } from "@/shared/utils/viewer-time";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import TagCore from "@/shared/components/core/tag/index.vue";
import classSessionService from "../services/class-session.service";
import type { ClassSession } from "../models/class-session.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { loadActiveOffers } from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import { dateRangeFilter, textFilter } from "@/modules/admin/utils/column-filters";

const slotLabel = (row: ClassSession): string => {
  if (!row.sessionDateRaw || !row.startTime) return row.sessionDate;
  const start = limaToViewer(row.sessionDateRaw, row.startTime);
  const day = dayjs(start.date, "YYYY-MM-DD").format("DD/MM/YYYY");

  return `${day} ${start.time.slice(0, 5)}`;
};

const columns: GridUiColumnProps<ClassSession>[] = [
  {
    field: "name",
    header: "Clase",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    type: "custom",
    render: (row: ClassSession) =>
      h(StackedCell, {
        primary: row.name,
        secondary: row.topic,
        mono: false,
      }),
  },
  {
    /*
     * De qué programa y curso es la clase. Sin esto el listado eran clases
     * sueltas: "Sesión 1" se repite en cada curso y no había forma de saber a
     * cuál pertenece sin abrir la edición.
     *
     * Se ordena por el nombre del curso a través de las relaciones del
     * modelo y se filtra por el programa.
     */
    field: "offerName",
    header: "Programa",
    sortable: true,
    sortField: "schedule.offerCourse.course.name",
    filterKey: "schedule.offerCourse.offer_id",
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
    render: (row: ClassSession) =>
      h(StackedCell, {
        primary: row.courseName ?? "—",
        secondary: row.offerPrefix ?? row.offerName,
        mono: true,
      }),
  },
  {
    field: "sessionDate",
    header: "Fecha y hora",
    ...dateRangeFilter("session_date"),
    sortable: true,
    sortField: "session_date",
    type: "custom",
    render: (row: ClassSession) =>
      h("div", { class: "flex flex-col gap-1 items-start" }, [
        h(
          "span",
          { class: "font-mono text-adm-sm text-secondary-500" },
          slotLabel(row),
        ),
        // Aviso: la clase cae en feriado. Se mantiene o se mueve desde Editar.
        row.holiday
          ? h(
              "span",
              {
                class:
                  "rounded bg-amber-100 px-1.5 py-0.5 text-adm-xs font-medium text-amber-800",
                title: "Cae en feriado: mantenla o cambia la fecha desde Editar.",
              },
              `Feriado: ${row.holiday}`,
            )
          : null,
      ]),
  },
  {
    field: "meetLink",
    header: "Enlace",
    ...textFilter("Enlace", "meet_link"),
    sortable: true,
    sortField: "meet_link",
    type: "custom",
    render: (row: ClassSession) =>
      safeWebUrl(row.meetLink)
        ? h(
            "a",
            {
              href: safeWebUrl(row.meetLink) ?? undefined,
              target: "_blank",
              rel: "noopener noreferrer",
              class: "text-adm-sm text-primary-500 underline",
            },
            "Videollamada",
          )
        : h("span", { class: "text-secondary-400" }, "—"),
  },
  {
    // En una clase `status` es el ciclo (pendiente/dictada), no habilitado/deshabilitado.
    style: "width: 8.125rem",
    field: "status",
    header: "Estado",
    sortable: true,
    sortField: "status",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        options: [
          { value: 0, name: "Pendiente" },
          { value: 1, name: "Dictada" },
        ],
        optionLabel: "name",
        optionValue: "value",
        placeholder: "Ingrese estado",
      },
    },
    type: "custom",
    render: (row: ClassSession) =>
      h(TagCore, {
        value: row.status === 1 ? "Dictada" : "Pendiente",
        severity: row.status === 1 ? "success" : "warn",
        rounded: true,
      }),
  },
];
</script>
<template>
  <!--
    ⚠️ `module` es el PATH real de la ruta, no la carpeta del módulo: el router
    monta este grupo bajo `academic` (ver `modules/enrollments/router/index.ts`),
    así que con "enrollments/..." los botones de crear y editar daban 404.
  -->
  <SectionList
    exportable
    :columns="columns"
    :services="{ exportPath: classSessionService.exportPath,
      list: (params: unknown) => classSessionService.list(params),
      delete: (ids: (number | string)[]) => classSessionService.delete(ids),
    }"
    :show-updated-at="false"
    :show-status="false"
    title="Clases"
    module="academic/class-sessions"
  />
</template>
