<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import courseEvaluationService from "../services/course-evaluation.service";
import type { CourseEvaluation } from "../models/course-evaluation.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { loadActiveOffers } from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import teacherService from "@/modules/admin/modules/people/modules/teachers/services/teacher.service";
import { OFFER_TYPE_OPTIONS } from "@/modules/admin/modules/catalog/modules/offers/constants/offer.constant";
import { minValueFilter, optionsFilter } from "@/modules/admin/utils/column-filters";
import evaluationTypeService from "@/modules/admin/modules/evaluations/modules/evaluation-types/services/evaluation-type.service";

/*
 * El listado mostraba solo nombre, peso y máximo: varias cohortes tienen
 * evaluaciones llamadas igual ("Examen Final"), así que sin curso y programa
 * las filas eran indistinguibles.
 */
const columns: GridUiColumnProps<CourseEvaluation>[] = [
  {
    field: "name",
    header: "Evaluación",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    type: "custom",
    render: (row: CourseEvaluation) =>
      h(
        "span",
        { class: "text-adm-base font-bold text-secondary-900" },
        row.name,
      ),
  },
  {
    field: "courseName",
    header: "Curso / Programa",
    sortable: true,
    sortField: "offerCourse.course.name",
    filterKey: "offerCourse.offer_id",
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
    render: (row: CourseEvaluation) =>
      h(StackedCell, {
        primary: row.courseName ?? "—",
        secondary: row.offerName,
        mono: false,
        plain: true,
      }),
  },
  {
    /*
     * Tipo del PROGRAMA (Curso / Línea), no de la evaluación. El diseño tiene
     * las dos columnas: esta es "Tipo" y la siguiente "Eval.".
     */
    field: "offerTypeLabel",
    header: "Tipo",
    sortable: true,
    sortField: "offerCourse.offer.type",
    ...optionsFilter("offerCourse.offer.type", "Selecciona el tipo", OFFER_TYPE_OPTIONS),
    type: "custom",
    render: (row: CourseEvaluation) =>
      row.offerTypeLabel
        ? h(StatusPill, {
            label: row.offerTypeLabel,
            tone: row.offerType === "learning_path" ? "accent" : "neutral",
            dot: false,
          })
        : h("span", { class: "text-secondary-400" }, "—"),
  },
  {
    field: "teacherName",
    header: "Docente",
    sortable: true,
    sortField: "offerCourse.teacher.user.first_name",
    filterKey: "offerCourse.teacher_id",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        filter: true,
        optionLabel: "full_name",
        optionValue: "document_number",
        placeholder: "Selecciona un docente",
        service: () => teacherService.all({ status: 1 }),
        autoLoad: true,
      },
    },
    type: "custom",
    render: (row: CourseEvaluation) =>
      h(
        "span",
        { class: "text-adm-sm text-secondary-500" },
        row.teacherName ?? "—",
      ),
  },
  {
    field: "evaluationTypeName",
    header: "Eval.",
    sortable: true,
    sortField: "evaluationType.name",
    filterKey: "evaluation_type_id",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        filter: true,
        optionLabel: "name",
        optionValue: "id",
        placeholder: "Selecciona un tipo",
        service: () => evaluationTypeService.all({ status: 1 }),
        autoLoad: true,
      },
    },
    type: "custom",
    render: (row: CourseEvaluation) =>
      h(StatusPill, {
        label: row.evaluationTypeName ?? "—",
        tone: "neutral",
        dot: false,
      }),
  },
  {
    field: "weight",
    header: "Peso",
    sortable: true,
    ...minValueFilter("Peso mínimo, ej. 20", "weight"),
    type: "custom",
    render: (row: CourseEvaluation) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-900" },
        `${row.weight}%`,
      ),
  },
  {
    field: "maxScore",
    header: "Nota máxima",
    sortable: true,
    sortField: "max_score",
    ...minValueFilter("Nota mínima, ej. 20", "max_score"),
    type: "custom",
    render: (row: CourseEvaluation) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-500" },
        String(row.maxScore),
      ),
  },
];
</script>
<template>
  <SectionList
    exportable
    :columns="columns"
    :services="{ exportPath: courseEvaluationService.exportPath,
      list: (params: unknown) => courseEvaluationService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        courseEvaluationService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => courseEvaluationService.delete(ids),
    }"
    :show-updated-at="false"
    title="Evaluaciones"
    module="evaluations/course-evaluations"
  />
</template>
