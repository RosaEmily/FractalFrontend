<script setup lang="ts">
import { h, ref } from "vue";
import { mdiEyeOutline } from "@mdi/js";
import SectionList from "@/modules/admin/components/Section/list.vue";
import templateService from "../services/template.service";
import TemplatePreviewDialog from "../components/template-preview-dialog.vue";
import type { Action } from "@/shared/components/ui/grid/column/type";
import type { CertificateTemplate } from "../models/template.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { FilterMatchMode } from "@primevue/core";
import { textFilter, yesNoFilter } from "@/modules/admin/utils/column-filters";

const columns: GridUiColumnProps<CertificateTemplate>[] = [
  {
    field: "name",
    header: "Nombre",
    sortable: true,
    showFilterMenu: true,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    type: "custom",
    render: (row: CertificateTemplate) =>
      h("span", { class: "text-adm-base font-bold text-secondary-900" }, row.name),
  },
  {
    field: "backgroundImage",
    header: "Fondo",
    type: "image",
    showFilterMenu: false,
    image: { fit: "contain", class: "h-10 w-auto max-w-24" },
  },
  {
    field: "isDefault",
    header: "Por defecto",
    sortable: true,
    sortField: "is_default",
    ...yesNoFilter("is_default", "Por defecto"),
    type: "custom",
    render: (row: CertificateTemplate) => {
      if (!row.isDefault) return h("span", { class: "text-secondary-400" }, "—");
      // Inactiva: la emisión automática de las líneas de carrera no la usa.
      if (row.status !== 1)
        return h(
          "span",
          {
            class: "text-adm-sm font-semibold text-danger",
            title: "Está inactiva: los certificados de líneas de carrera no se emitirán solos.",
          },
          "Por defecto (inactiva)",
        );
      return h("span", { class: "text-adm-sm font-semibold text-primary-600" }, "Por defecto");
    },
  },
  {
    field: "fontFamily",
    header: "Fuente",
    sortable: true,
    sortField: "font_family",
    ...textFilter("Fuente", "font_family"),
  },
];

const previewId = ref<number | string | null>(null);
const previewOpen = ref(false);

const extraActions: Action[] = [
  {
    type: "button",
    icon: mdiEyeOutline,
    label: "Vista previa",
    handler: (ids) => {
      previewId.value = ids[0] ?? null;
      previewOpen.value = true;
    },
  },
];
</script>
<template>
  <SectionList
    exportable
    :extra-actions="extraActions"
    :columns="columns"
    :services="{
      exportPath: templateService.exportPath,
      list: (params: unknown) => templateService.list(params),
      status: (ids: (number | string)[], state?: 0 | 1) =>
        templateService.status(ids, state ?? 1),
      delete: (ids: (number | string)[]) => templateService.delete(ids),
    }"
    :show-updated-at="false"
    title="Plantillas de certificado"
    module="certification/templates"
  />
  <TemplatePreviewDialog v-model="previewOpen" :template-id="previewId" />
</template>
