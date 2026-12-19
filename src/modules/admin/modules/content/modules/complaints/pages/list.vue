<script setup lang="ts">
import { h, ref } from "vue";
import { mdiEyeOutline } from "@mdi/js";
import { FilterMatchMode } from "@primevue/core";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import ComplaintDetailDialog from "../components/complaint-detail-dialog.vue";
import complaintService from "../services/complaint.service";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import {
  COMPLAINT_STATE_LABEL,
  COMPLAINT_STATE_OPTIONS,
  COMPLAINT_STATE_TONE,
  COMPLAINT_TYPE_OPTIONS,
} from "../constants/complaint.constant";
import type { Complaint } from "../models/complaint.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { dateRangeFilter, textFilter } from "@/modules/admin/utils/column-filters";

const detailVisible = ref(false);
const detailLoading = ref(false);
const detail = ref<Complaint | null>(null);
const list = ref<{ refresh: () => void } | null>(null);
const toast = useToastStore();

/** El diálogo se abre de inmediato, con su estado de carga, para que el clic tenga efecto. */
const latestDetail = useLatestRequest();

const openDetail = async (ids: (number | string)[]) => {
  const [id] = ids;
  if (id === undefined) return;

  const isCurrent = latestDetail.begin();
  detail.value = null;
  detailLoading.value = true;
  detailVisible.value = true;

  const { data } = await safeRequest(() => complaintService.edit(id), { showAlert: false });
  // Una hoja pedida antes y que llega tarde no debe pisar la que se abrió después.
  if (!isCurrent()) return;
  detail.value = data ?? null;
  detailLoading.value = false;

  // Sin detalle no hay nada que mostrar: se cierra y se avisa.
  if (!data) {
    detailVisible.value = false;
    toast.showToastError({ detail: "No se pudo cargar la hoja de reclamación. Inténtalo de nuevo." });
  }
};

const columns: GridUiColumnProps<Complaint>[] = [
  {
    field: "code",
    header: "Código",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    style: "width: 9.375rem",
    type: "custom",
    render: (row: Complaint) =>
      h("span", { class: "font-mono text-adm-sm font-semibold text-secondary-900" }, row.code),
  },
  {
    field: "fullName",
    header: "Consumidor",
    // Filtra por número de documento (el nombre se guarda en dos columnas).
    filterKey: "document_number",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
        type: "custom",
    render: (row: Complaint) =>
      h("div", { class: "min-w-48" }, [
        h("p", { class: "text-adm-base font-semibold text-secondary-900" }, row.fullName),
        h("p", { class: "text-adm-sm text-secondary-500" }, `${row.documentType} ${row.documentNumber}`),
      ]),
  },
  {
    field: "email",
    header: "Correo",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.CONTAINS },
    type: "custom",
    render: (row: Complaint) => h("span", { class: "text-adm-sm text-secondary-500 break-all" }, row.email),
  },
  {
    field: "type",
    header: "Tipo",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        optionLabel: "label",
        optionValue: "value",
        placeholder: "Selecciona un tipo",
        options: COMPLAINT_TYPE_OPTIONS,
      },
    },
    style: "width: 7.5rem",
    type: "custom",
    render: (row: Complaint) => h(StatusPill, { label: row.typeLabel, tone: "accent" }),
  },
  {
    field: "goodDescription",
    header: "Bien contratado",
    ...textFilter("Producto o servicio", "good_description"),
    type: "custom",
    render: (row: Complaint) =>
      h("p", { class: "min-w-48 line-clamp-2 text-adm-base text-secondary-500", title: row.detail }, [
        row.contractedLabel,
        " · ",
        row.goodDescription,
      ]),
  },
  {
    field: "dueAt",
    header: "Responder antes del",
    ...dateRangeFilter("due_at"),
    sortField: "due_at",
    sortable: true,
    style: "width: 10.625rem",
    type: "custom",
    render: (row: Complaint) =>
      h(
        "span",
        {
          class: [
            "font-mono text-adm-sm",
            row.isOverdue ? "text-danger-DEFAULT font-semibold" : "text-secondary-500",
          ],
        },
        row.dueAtLabel ?? "—",
      ),
  },
  {
    field: "state",
    header: "Estado",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        optionLabel: "label",
        optionValue: "value",
        placeholder: "Selecciona un estado",
        options: COMPLAINT_STATE_OPTIONS,
      },
    },
    style: "width: 8.75rem",
    type: "custom",
    render: (row: Complaint) =>
      h(StatusPill, { label: COMPLAINT_STATE_LABEL[row.state], tone: COMPLAINT_STATE_TONE[row.state] }),
  },
  {
    field: "actions",
    header: "Acciones",
    actions: [
      {
        type: "button",
        icon: mdiEyeOutline,
        handler: openDetail,
        buttonProps: { severity: "secondary", text: true },
      },
    ],
  },
];
</script>

<template>
  <!-- Registro legal: se abre y se responde, no se crea, edita ni elimina desde el panel. -->
  <SectionList
    exportable
    ref="list"
    :columns="columns"
    :services="{ exportPath: complaintService.exportPath, list: (params: unknown) => complaintService.list(params) }"
    :show-status="false"
    :show-delete="false"
    :show-create="false"
    :show-edit="false"
    :show-updated-at="false"
    sort-field="created_at"
    :sort-order="-1"
    title="Libro de reclamaciones"
    module="content/complaints"
  />

  <ComplaintDetailDialog
    v-model="detailVisible"
    :complaint="detail"
    :loading="detailLoading"
    @saved="list?.refresh()"
  />
</template>
