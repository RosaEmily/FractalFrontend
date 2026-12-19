<script setup lang="ts">
import { h, ref } from "vue";
import { ModalCore } from "@/shared/components";
import SectionList from "@/modules/admin/components/Section/list.vue";
import { FilterMatchMode } from "@primevue/core";
import AttendedCell from "../components/attended-cell.vue";
import contactMessageService from "../services/contact-message.service";
import type { ContactMessage } from "../models/contact-message.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { dateRangeFilter, textFilter } from "@/modules/admin/utils/column-filters";

// Mensaje abierto en el diálogo (texto completo)
const selected = ref<ContactMessage | null>(null);
const visible = ref(false);
const openMessage = (row: ContactMessage) => {
  selected.value = row;
  visible.value = true;
};

const columns: GridUiColumnProps<ContactMessage>[] = [
  {
    field: "createdAt",
    header: "Recibido",
    ...dateRangeFilter("created_at"),
    type: "date",
    style: "width: 10.625rem",
  },
  {
    field: "fullName",
    header: "Contacto",
    ...textFilter("Correo del contacto", "email"),
    type: "custom",
    render: (row: ContactMessage) =>
      h("div", { class: "min-w-48" }, [
        h(
          "p",
          { class: "text-adm-base font-semibold text-secondary-900" },
          row.fullName,
        ),
        h(
          "p",
          { class: "text-adm-sm text-secondary-500 break-all" },
          row.email,
        ),
        row.phone
          ? h("p", { class: "text-adm-sm text-secondary-500" }, row.phone)
          : null,
      ]),
  },
  {
    field: "program",
    header: "Programa de interés",
    ...textFilter("Programa", "program_interest"),
    type: "custom",
    render: (row: ContactMessage) =>
      h(
        "p",
        { class: "min-w-40 text-adm-base text-secondary-500" },
        [row.program ?? "—", row.profession ? ` · ${row.profession}` : ""].join(
          "",
        ),
      ),
  },
  {
    field: "message",
    header: "Mensaje",
    ...textFilter("Texto del mensaje", "message"),
    type: "custom",
    // Recortado: al hacer clic se abre el texto completo.
    render: (row: ContactMessage) =>
      h(
        "button",
        {
          type: "button",
          class: "min-w-64 text-left cursor-pointer",
          title: "Ver mensaje completo",
          "aria-label": "Ver mensaje completo",
          onClick: () => openMessage(row),
        },
        h("p", { class: "line-clamp-3 text-adm-base text-secondary-500" }, row.message),
      ),
  },
  {
    // El filtro viaja con el nombre de la columna de la API.
    field: "isAttended",
    filterKey: "is_attended",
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
        options: [
          { label: "Pendiente", value: 0 },
          { label: "Atendido", value: 1 },
        ],
      },
    },
    style: "width: 8.125rem",
    type: "custom",
    render: (row: ContactMessage) =>
      h(AttendedCell, { id: row.id, attended: row.isAttended }),
  },
];
</script>
<template>
  <!-- Solo lectura: lo que llega del formulario no se crea ni se edita en el panel. -->
  <SectionList
    exportable
    :columns="columns"
    :services="{
      exportPath: contactMessageService.exportPath,
      list: (params: unknown) => contactMessageService.list(params),
      delete: (ids: (number | string)[]) => contactMessageService.delete(ids),
    }"
    :show-status="false"
    :show-updated-at="false"
    :show-create="false"
    :show-edit="false"
    sort-field="created_at"
    :sort-order="-1"
    title="Mensajes de contacto"
    module="content/contact-messages"
  />

  <ModalCore v-model="visible" header="Mensaje de contacto" modal dismissable-mask :style="{ width: '36rem', maxWidth: '95vw' }">
    <div v-if="selected" class="flex flex-col gap-3">
      <div>
        <p class="text-adm-base font-semibold text-secondary-900">{{ selected.fullName }}</p>
        <p class="text-adm-sm text-secondary-500 break-all">{{ selected.email }}<span v-if="selected.phone"> · {{ selected.phone }}</span></p>
        <p class="text-adm-sm text-secondary-500">{{ selected.createdAt }}</p>
      </div>
      <p class="text-adm-base text-secondary-900 whitespace-pre-line break-words">{{ selected.message }}</p>
    </div>
  </ModalCore>
</template>
