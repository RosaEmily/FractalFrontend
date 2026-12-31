<script setup lang="ts">
import { h, ref } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import certificateService from "../services/certificate.service";
import type { Certificate } from "../models/certificate.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { mdiEyeOutline, mdiFolderZipOutline } from "@mdi/js";
import CertificatePreviewDialog from "../components/certificate-preview-dialog.vue";
import { useFileDownload } from "@/shared/composables/useFileDownload";
import type { Action } from "@/shared/components/ui/grid/column/type";
import type { BulkAction } from "@/modules/admin/components/Section/list/types";
import { useToastStore } from "@/shared/stores/useToastStore";
import courseService from "@/modules/admin/modules/catalog/modules/courses/services/course.service";
import { dateRangeFilter, optionsFilter } from "@/modules/admin/utils/column-filters";
import { SUBJECT_COURSE, SUBJECT_PATH, withSubjectTypeFilter } from "@/modules/admin/utils/subject-type-filter";

/*
 * El listado mostraba solo código y fecha: no decía de quién ni de qué era cada
 * certificado, que es lo primero que se busca al entrar. El alumno va con su
 * documento debajo porque es su identificador real en el sistema.
 */
const columns: GridUiColumnProps<Certificate>[] = [
  {
    field: "code",
    header: "Código",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    type: "custom",
    render: (row: Certificate) =>
      h(
        "span",
        { class: "font-mono text-adm-sm font-bold text-primary-600" },
        row.code,
      ),
  },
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
    render: (row: Certificate) =>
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
    render: (row: Certificate) =>
      h(StackedCell, {
        primary: row.subjectName ?? "—",
        secondary: row.templateName,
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
    ...optionsFilter("subject_type", "Selecciona el tipo", [
      { label: "Curso", value: SUBJECT_COURSE },
      { label: "Línea de carrera", value: SUBJECT_PATH },
    ]),
    type: "custom",
    render: (row: Certificate) =>
      h(StatusPill, {
        label: row.subjectTypeLabel,
        // El diploma de línea es el caso excepcional: se distingue en color.
        tone: row.subjectType === "learning_path" ? "accent" : "neutral",
        dot: false,
      }),
  },
  {
    field: "issuedDateLabel",
    header: "Emitido el",
    ...dateRangeFilter("issued_date"),
    sortable: true,
    // El modelo usa camelCase pero el `order` viaja literal a la API.
    sortField: "issued_date",
    type: "custom",
    render: (row: Certificate) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-500" },
        row.issuedDateLabel,
      ),
  },
];

const { download } = useFileDownload();

/* El documento firmado (PDF) del certificado: se ve primero y desde ahí se descarga. */
const previewId = ref<number | string | null>(null);
const previewOpen = ref(false);
const extraActions: Action[] = [
  {
    type: "button",
    icon: mdiEyeOutline,
    label: "Ver certificado",
    handler: (ids) => {
      previewId.value = ids[0] ?? null;
      previewOpen.value = true;
    },
  },
];

/*
 * Descarga masiva: un ZIP con el PDF de cada certificado marcado, nombrado
 * `DNI_Nombre_Curso_Fecha.pdf`. La API admite hasta 50 por vez.
 */
const MAX_ZIP = 50;
const toast = useToastStore();
const bulkActions: BulkAction[] = [
  {
    label: "Descargar ZIP",
    icon: mdiFolderZipOutline,
    handler: (ids) => {
      if (ids.length > MAX_ZIP) {
        toast.showToastWarning({
          summary: "Demasiados certificados",
          detail: `Puedes descargar hasta ${MAX_ZIP} a la vez. Marcaste ${ids.length}.`,
        });
        return;
      }
      return download(
        `certification/certificates/actions/download-zip?ids=${ids.map((id) => encodeURIComponent(String(id))).join(",")}`,
        "certificados.zip",
      );
    },
  },
];
</script>
<template>
  <SectionList
    exportable
    :extra-actions="extraActions"
    :bulk-actions="bulkActions"
    :columns="columns"
    :services="{ exportPath: certificateService.exportPath,
      exportParams: withSubjectTypeFilter,
      list: (params: unknown) => certificateService.list(withSubjectTypeFilter(params)),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        certificateService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => certificateService.delete(ids),
    }"
    :show-updated-at="false"
    title="Certificaciones"
    module="certification/certificates"
    sort-field="issued_date"
    :sort-order="-1"
  />
  <CertificatePreviewDialog v-model="previewOpen" :certificate-id="previewId" />
</template>
