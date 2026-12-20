<script setup lang="ts">
import { h } from "vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import faqService from "../services/faq.service";
import { richPlainText } from "@/shared/utils/rich-text";
import type { Faq } from "../models/faq.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import { textFilter } from "@/modules/admin/utils/column-filters";

const columns: GridUiColumnProps<Faq>[] = [
  {
    field: "question",
    header: "Pregunta",
    sortable: true,
    ...textFilter("Pregunta", "question"),
  },
  {
    field: "answer",
    header: "Respuesta",
    ...textFilter("Texto de la respuesta", "answer"),
    sortable: true,
    /*
     * Las respuestas son párrafos: en una celda de texto plano la columna se
     * estrechaba y la fila crecía a 15+ líneas en móvil. Se recorta a 3 líneas
     * con un ancho mínimo; el texto completo está en el título y en Editar.
     */
    type: "custom",
    render: (row: Faq) => {
      // La respuesta es HTML del editor: en la tabla se muestra solo su texto.
      const text = richPlainText(row.answer);
      return h(
        "p",
        {
          class: "min-w-64 line-clamp-3 text-adm-base text-secondary-500",
          title: text,
        },
        text,
      );
    },
  },
];
</script>
<template>
  <SectionList
    exportable
    :columns="columns"
    :services="{
      exportPath: faqService.exportPath,
      list: (params: unknown) => faqService.list(params),
      delete: (ids: (number | string)[]) => faqService.delete(ids),
    }"
    :show-status="false"
    :show-updated-at="false"
    title="Preguntas frecuentes"
    module="content/faqs"
  />
</template>
