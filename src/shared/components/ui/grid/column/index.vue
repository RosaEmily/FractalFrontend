<script setup lang="ts" generic="T">
import ImageCore from "@/shared/components/core/image/index.vue";
import TagCore from "@/shared/components/core/tag/index.vue";
import Filter from "./filters.vue";
import SelectCore from "@/shared/components/core/select/index.vue";
import { usePrimeVue } from "primevue/config";
import ArrayComponent from "./type/array.vue";

import ColumnActions from "./type/actions.vue";

import { formatValue, formatUrlValue, hasMatchModes } from "../utils/format";
import type { GridUiColumnProps } from "../type";
import { STATUS } from "../constants";
import Column from "primevue/column";
import { computed } from "vue";
import { useFrozenColumns } from "../composables/use-frozen-columns";
import { useMediaQuery } from "@/shared/composables/useMediaQuery";
import { NARROW_SCREEN } from "../constants";

const props = withDefaults(defineProps<{ col: GridUiColumnProps<T> }>(), {});
const { frozen } = useFrozenColumns();
const isNarrow = useMediaQuery(NARROW_SCREEN);

/**
 * Las clases van literales, no interpoladas: Tailwind escanea el código
 * fuente y no detecta nombres construidos en runtime.
 */
const FIT_CLASS = {
  contain: "object-contain",
  cover: "object-cover",
} as const;

const imageClass = computed(() => {
  const image = props.col.image;
  const fit = FIT_CLASS[image?.fit ?? "contain"];
  const size = image?.class ?? "h-10 w-auto max-w-40";
  return `${fit} rounded ${size}`;
});

/*
 * El selector de modo propio de PrimeVue no sirve aquí: con filtros planos
 * revienta al elegir (espera `constraints`) y su lista se monta en <body>, así
 * que el clic cierra el menú. Se pinta dentro del menú, con las mismas opciones.
 */
const primevue = usePrimeVue();
const matchModes = computed(() =>
  hasMatchModes(props.col)
    ? (primevue.config.filterMatchModeOptions?.text ?? []).map(
        (value: string) => ({
          value,
          label: (primevue.config.locale as unknown as Record<string, string>)[
            value
          ],
        }),
      )
    : [],
);

// `filterKey` es solo del grid: no se reenvía a PrimeVue.
const col = computed(() => ({
  ...props.col,
  filterKey: undefined,
  /*
   * "Limpiar" devuelve el filtro a su modo por defecto de PrimeVue (contains).
   * Con un selector múltiple eso mandaba `contains` con una lista de ids y la
   * API fallaba con 500: el modo por defecto es el que declara la columna.
   */
  filterMatchMode:
    props.col.filterMatchMode ??
    (props.col.filter as { matchMode?: string } | undefined)?.matchMode,
  showFilterMatchModes: false,
  showAddButton: false,
  showFilterOperator: false,
}));
</script>

<template>
  <Column
    v-bind="col"
    :key="col.field"
    :field="String(col.field)"
    :frozen="(col.field === 'actions' && frozen.right && !isNarrow) || col.frozen"
    :align-frozen="col.field === 'actions' ? 'right' : col.alignFrozen"
    :header-class="`uppercase ${
      col.field === 'actions' ? '!text-center' : '!text-left'
    } ${col.headerClass || ''}`"
  >
    <template #body="{ data }">
      <!--
        El contenido va a la izquierda salvo la columna de acciones, que se
        centra junto a su cabecera; `col.class` permite ajustarlo por columna.
      -->
      <div
        class="flex items-center"
        :class="[
          col.field === 'actions'
            ? 'justify-center text-center'
            : 'justify-start text-left',
          col.class,
        ]"
      >
        <slot name="cell" :row="data" :col="col" :value="data[col.field]">
          <template v-if="col.field == 'actions' && col.actions?.length">
            <ColumnActions
              :col="col"
              :data="data"
              @state-change="(key, value) => (data[key] = value)"
            />
          </template>
          <template v-else>
            <!-- Imagen -->
            <!--
              ImageCore expone `src` e `imageClass`; `img`/`baseClasses` no
              son props suyas y v-bind las descartaba, dejando la celda vacía.
              Por defecto se usa object-contain con alto fijo y ancho libre:
              `cover` en un cuadrado recorta los banners panorámicos.
            -->
            <ImageCore
              v-if="col.type === 'image' && data[col.field]"
              :src="String(data[col.field])"
              :image-class="imageClass"
              preview
            />

            <span v-else-if="col.type === 'image'" class="text-secondary-400">
              —
            </span>

            <!-- Status -->
            <template v-else-if="col.type === 'state'">
              <TagCore
                v-if="STATUS[data[col.field]]"
                v-bind="STATUS[data[col.field]]"
              />
            </template>

            <!-- URL -->
            <a
              v-else-if="col.type === 'url'"
              :href="String(formatUrlValue(col, data).href ?? '')"
              :target="col.url?.target ?? '_self'"
              class="underline font-semibold"
            >
              {{ formatUrlValue(col, data).text }}
            </a>

            <!-- Custom -->
            <component
              v-else-if="col.type === 'custom'"
              :is="col.render?.(data)"
            />

            <!-- Array -->
            <ArrayComponent
              v-else-if="Array.isArray(data[col.field])"
              :items="data[col.field]"
              :display-separator="col.displaySeparator"
              :key-separator="col.keySeparator"
              :key-to-render="col.keyToRender"
              :max-visible="col.maxVisible"
              :tone="col.chipTone"
              :numbered="col.chipNumbered"
            />

            <!-- Generales (text, number, currency, date, datetime) -->
            <span v-else>
              {{ formatValue(col, data) }}
            </span>
          </template>
        </slot>
      </div>
    </template>
    <template v-if="col.showFilterMenu" #filter="{ filterModel }">
      <SelectCore
        v-if="matchModes.length"
        v-model="filterModel.matchMode"
        class="mb-2"
        append-to="self"
        :options="matchModes"
        option-label="label"
        option-value="value"
        aria-label="Modo de coincidencia"
      />
      <Filter v-model="filterModel.value" :config="col.filterConfig" />
    </template>
  </Column>
</template>
