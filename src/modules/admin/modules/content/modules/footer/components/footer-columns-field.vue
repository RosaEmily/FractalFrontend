<script setup lang="ts">
/**
 * Editor de las columnas de enlaces del pie.
 *
 * `CrudForm` no maneja arrays anidados, así que las columnas viven en un `ref`
 * de la página y se inyectan al guardar (mismo patrón que `OfferCoursesField`).
 * La columna de Contacto no se edita acá: sale de Sitio web → Contactos.
 */
import { mdiPlus } from "@mdi/js";
import { ButtonCore, InputTextCore, SelectCore } from "@/shared/components";
import FooterIcon from "@/shared/components/footer-icon.vue";
import {
  FOOTER_ICON_OPTIONS,
  defaultFooterIcon,
} from "@/shared/utils/footer-icons";
import type {
  FooterColumnDTO,
  FooterLinkDTO,
  FooterLinkType,
} from "../dto/footer.dto";

const MAX_COLUMNS = 3;
const MAX_LINKS = 10;
/** Fuera del template: vue-tsc pierde el alcance del v-for con `//` en un atributo. */
const URL_PLACEHOLDER = "https://...";

const columns = defineModel<FooterColumnDTO[]>({ required: true });

defineProps<{
  pageOptions: { slug: string; title: string }[];
  /** Mensaje de la última validación, por `columna-enlace` o `columna`. */
  errors: Record<string, string>;
  /** Muestra solo esa columna (clic en el lienzo); sin valor, todas. */
  focus?: number | null;
}>();

const TYPE_OPTIONS: { value: FooterLinkType; label: string }[] = [
  { value: "page", label: "Página del sitio" },
  { value: "url", label: "Enlace externo" },
  { value: "faqs", label: "Preguntas frecuentes" },
];

const addColumn = () => {
  if (columns.value.length >= MAX_COLUMNS) return;
  columns.value = [...columns.value, { title: "", links: [] }];
};
const removeColumn = (index: number) => {
  columns.value = columns.value.filter((_, i) => i !== index);
};
const addLink = (column: FooterColumnDTO) => {
  if (column.links.length >= MAX_LINKS) return;
  const link: FooterLinkDTO = {
    label: "",
    type: "page",
    page: null,
    url: null,
    icon: null,
  };
  column.links = [...column.links, link];
};
const removeLink = (column: FooterColumnDTO, index: number) => {
  column.links = column.links.filter((_, i) => i !== index);
};
</script>

<template>
  <div class="space-y-4">
    <p v-if="focus == null" class="text-adm-sm text-secondary-400">
      Hasta {{ MAX_COLUMNS }} columnas, de {{ MAX_LINKS }} enlaces cada una. La
      columna de Contacto se arma sola con Sitio web → Contactos. Si no eliges
      ícono, se usa uno según el tipo de enlace.
    </p>

    <p
      v-if="!columns.length && focus == null"
      class="text-adm-base text-secondary-400 border border-dashed border-line rounded-adm-md px-4 py-5"
    >
      Todavía no hay columnas. El pie solo muestra marca, contacto y redes.
    </p>

    <div
      v-for="(column, columnIndex) in columns"
      :key="columnIndex"
      v-show="focus == null || focus === columnIndex"
      class="border border-line rounded-adm-md bg-admin-bg p-4 space-y-3"
    >
      <div class="flex items-start gap-3">
        <div class="flex-1 min-w-0">
          <InputTextCore
            v-model="column.title"
            label="Título de la columna"
            placeholder="Información"
            :invalid="!!errors[`${columnIndex}`]"
            :message-error="errors[`${columnIndex}`]"
          />
        </div>
        <ButtonCore
          class="!w-auto mt-6 shrink-0"
          severity="danger"
          text
          label="Quitar columna"
          @click="removeColumn(columnIndex)"
        />
      </div>

      <div
        v-for="(link, linkIndex) in column.links"
        :key="linkIndex"
        class="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-3 gap-y-3 items-start bg-white border border-line rounded-adm-md p-3"
      >
        <InputTextCore
          v-model="link.label"
          label="Texto"
          placeholder="Política de privacidad"
          :invalid="!!errors[`${columnIndex}-${linkIndex}`]"
          :message-error="errors[`${columnIndex}-${linkIndex}`]"
        />
        <div class="flex items-end gap-2">
          <span
            class="size-9 shrink-0 mb-px rounded-adm-md bg-primary-500/10 text-primary-500 flex items-center justify-center"
            v-tooltip.top="'Así se verá'"
          >
            <FooterIcon
              :name="link.icon || defaultFooterIcon(link.type)"
              :size="16"
            />
          </span>
          <div class="flex-1 min-w-0">
            <SelectCore
              v-model="link.icon"
              label="Ícono"
              :options="FOOTER_ICON_OPTIONS"
              option-label="label"
              option-value="value"
              placeholder="Automático"
              show-clear
            />
          </div>
        </div>
        <ButtonCore
          class="!w-auto md:mt-6 justify-self-end"
          severity="danger"
          text
          label="Quitar"
          @click="removeLink(column, linkIndex)"
        />
        <SelectCore
          v-model="link.type"
          label="Lleva a"
          :options="TYPE_OPTIONS"
          option-label="label"
          option-value="value"
        />
        <SelectCore
          v-if="link.type === 'page'"
          v-model="link.page"
          label="Página"
          :options="pageOptions"
          option-label="title"
          option-value="slug"
          placeholder="Elige una página"
        />
        <InputTextCore
          v-else-if="link.type === 'url'"
          v-model="link.url"
          label="Dirección"
          :placeholder="URL_PLACEHOLDER"
        />
        <p v-else class="text-adm-sm text-secondary-400 md:mt-8">
          Baja hasta las preguntas de la página de Contacto.
        </p>
      </div>

      <ButtonCore
        v-if="column.links.length < MAX_LINKS"
        class="!w-auto"
        severity="secondary"
        outlined
        size="small"
        label="Agregar enlace"
        @click="addLink(column)"
      >
        <template #icon>
          <svg viewBox="0 0 24 24" class="size-4 fill-current">
            <path :d="mdiPlus" />
          </svg>
        </template>
      </ButtonCore>
    </div>

    <ButtonCore
      v-if="columns.length < MAX_COLUMNS && focus == null"
      class="!w-auto"
      severity="secondary"
      outlined
      size="small"
      label="Agregar columna"
      @click="addColumn"
    />
  </div>
</template>
