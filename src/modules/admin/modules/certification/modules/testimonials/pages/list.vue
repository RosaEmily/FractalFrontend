<script setup lang="ts">
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import { computed, h } from "vue";
import { useBulkFeature } from "@/modules/admin/composables/useBulkFeature";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import { HeroCore } from "@/shared/components";
import { mdiStar, mdiStarOutline } from "@mdi/js";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import testimonialService from "../services/testimonial.service";
import type { Testimonial } from "../models/testimonial.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { SUBJECT_COURSE, SUBJECT_PATH, withSubjectTypeFilter } from "@/modules/admin/utils/subject-type-filter";
import courseService from "@/modules/admin/modules/catalog/modules/courses/services/course.service";

const toastStore = useToastStore();
// Destacar es un permiso aparte de editar: sin él la estrella solo se mira.
const canFeature = computed(() => useUserStore().can("TESTIMONIALS_FEATURE"));

// En lote viaja la huella de cada texto, igual que con la estrella.
const { listRef, actions: featureActions } = useBulkFeature<Testimonial>((_ids, rows, featured) =>
  testimonialService.featured(rows, featured),
);

/**
 * Curación editorial inline: clic en la estrella alterna `is_featured` sin
 * abrir el formulario. Al guardar se muta la fila misma, sin recargar: es el
 * objeto reactivo que ya pinta la tabla. Solo se recarga ante un 409 (el
 * texto cambió desde que se cargó el listado).
 */
async function toggleFeatured(row: Testimonial) {
  if (!canFeature.value) return;
  const nextValue = !row.isFeatured;
  const { status, error } = await safeRequest(
    () => testimonialService.featured([row], nextValue),
    { showAlert: false },
  );

  if (status) {
    row.isFeatured = nextValue;
    toastStore.showToastSuccess({
      summary: "Curación editorial",
      detail: nextValue
        ? "Testimonio destacado en la landing."
        : "Testimonio quitado de la landing.",
    });
  } else if (error?.httpCode === 409) {
    toastStore.showToastError({ detail: error.message });
    listRef.value?.refresh();
  } else {
    toastStore.showToastError({ detail: "No se pudo actualizar el destacado." });
  }
}

/*
 * El listado necesita decir de quién y de qué es cada testimonio para poder
 * curarlo, igual que Certificados.
 */
const columns: GridUiColumnProps<Testimonial>[] = [
  {
    field: "studentName",
    header: "Alumno",
    // Solo ordena los de curso: el diploma de línea de carrera cuelga de otro ítem.
    sortable: true,
    sortField: "enrollmentCourse.enrollment.student.user.first_name",
    filterKey: "enrollmentCourse.enrollment.student.user.first_name",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    filterConfig: {
      component: "input",
      inputProps: { placeholder: "Nombre del alumno" },
    },
    type: "custom",
    render: (row: Testimonial) =>
      h(StackedCell, {
        primary: row.studentName ?? "—",
        secondary: row.studentDocument,
        plain: true,
      }),
  },
  {
    field: "subjectName",
    header: "Curso / Línea",
    sortable: true,
    sortField: "enrollmentCourse.offerCourses.course.name",
    filterKey: "enrollmentCourse.offerCourses.course_id",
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
    render: (row: Testimonial) =>
      h(StackedCell, {
        primary: row.subjectName ?? "—",
        secondary: row.subjectTypeLabel,
        mono: false,
        plain: true,
      }),
  },
  {
    field: "subjectTypeLabel",
    header: "Tipo",
    // Los diplomas de línea son los que tienen ítem de matrícula.
    sortable: true,
    sortField: "enrollment_item_id",
    // Centinela: la API no tiene un campo "tipo"; se traduce en `withSubjectTypeFilter`.
    filterKey: "subject_type",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        optionLabel: "label",
        optionValue: "value",
        placeholder: "Selecciona el tipo",
        options: [
          { label: "Curso", value: SUBJECT_COURSE },
          { label: "Línea de carrera", value: SUBJECT_PATH },
        ],
      },
    },
    type: "custom",
    render: (row: Testimonial) =>
      h(StatusPill, {
        label: row.subjectTypeLabel,
        tone: row.subjectType === "learning_path" ? "accent" : "neutral",
        dot: false,
      }),
  },
  {
    field: "rating",
    header: "Calificación",
    filterKey: "rating",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        optionLabel: "label",
        optionValue: "value",
        placeholder: "Selecciona la calificación",
        options: [1, 2, 3, 4, 5].map((n) => ({ label: `${n} ★`, value: n })),
      },
    },
    sortable: true,
    type: "custom",
    render: (row: Testimonial) =>
      h(
        "span",
        { class: "font-mono text-adm-sm font-bold text-secondary-900" },
        `${row.rating.toFixed(1)} ★`,
      ),
  },
  {
    field: "body",
    header: "Testimonio",
    filterKey: "body",
    sortable: true,
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    filterConfig: {
      component: "input",
      inputProps: { placeholder: "Texto del testimonio" },
    },
    type: "custom",
    render: (row: Testimonial) =>
      h(
        "span",
        { class: "line-clamp-2 text-adm-sm text-secondary-500" },
        row.body,
      ),
  },
  {
    field: "isFeatured",
    header: "Destacado",
    filterKey: "is_featured",
    sortable: true,
    sortField: "is_featured",
    style: "width: 6.875rem",
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        options: [
          { value: 1, name: "Destacado" },
          { value: 0, name: "No destacado" },
        ],
        optionLabel: "name",
        optionValue: "value",
        placeholder: "Ingrese destacado",
      },
    },
    type: "custom",
    render: (row: Testimonial) =>
      h(
        "button",
        {
          type: "button",
          class: [
            "inline-flex size-8 items-center justify-center rounded-adm-sm transition-colors",
            row.isFeatured
              ? "text-primary-500 hover:bg-primary-50"
              : "text-secondary-300 hover:bg-surface-page",
          ],
          title: row.isFeatured
            ? "Quitar de la landing"
            : "Destacar en la landing",
          disabled: !canFeature.value,
          onClick: () => toggleFeatured(row),
        },
        [h(HeroCore, { path: row.isFeatured ? mdiStar : mdiStarOutline, class: "size-4" })],
      ),
  },
];
</script>
<template>
  <SectionList
    ref="listRef"
    exportable
    :bulk-actions="canFeature ? featureActions : undefined"
    :columns="columns"
    :services="{
      exportPath: testimonialService.exportPath,
      exportParams: withSubjectTypeFilter,
      list: (params: unknown) => testimonialService.list(withSubjectTypeFilter(params)),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        testimonialService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => testimonialService.delete(ids),
    }"
    :show-updated-at="false"
    title="Testimonios"
    module="certification/testimonials"
    sort-field="updated_at"
    :sort-order="-1"
  />
</template>
