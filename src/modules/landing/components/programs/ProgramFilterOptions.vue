<script setup lang="ts" generic="T extends string | number">
/**
 * Opciones de un grupo de filtro. Con listas largas muestra las primeras,
 * ofrece buscar y "ver más"; lo marcado nunca queda oculto.
 */
import { computed, ref } from "vue";
import { mdiClose, mdiMagnify } from "@mdi/js";
import { HeroCore, InputTextCore } from "@/shared/components";
import ProgramFilterRow from "./ProgramFilterRow.vue";

const props = withDefaults(
  defineProps<{
    options: { id: T; label: string; count: number }[];
    selected: T[];
    limit?: number;
    /** Desde cuántas opciones aparece el buscador. */
    searchFrom?: number;
    searchLabel?: string;
  }>(),
  { limit: 5, searchFrom: 9, searchLabel: "Buscar" },
);

defineEmits<{ toggle: [id: T] }>();

const query = ref("");
const expanded = ref(false);

/** Sin tildes ni mayúsculas: "gestion" encuentra "Gestión". */
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

const searchable = computed(() => props.options.length >= props.searchFrom);
const collapsible = computed(() => props.options.length > props.limit);

const matches = computed(() => {
  const term = normalize(query.value);
  return term ? props.options.filter((o) => normalize(o.label).includes(term)) : props.options;
});

const visible = computed(() => {
  if (expanded.value || query.value.trim()) return matches.value;
  return matches.value.filter((o, i) => i < props.limit || props.selected.includes(o.id));
});

const hidden = computed(() => matches.value.length - visible.value.length);
</script>

<template>
  <div>
    <div v-if="searchable" class="relative mb-2">
      <HeroCore
        :path="mdiMagnify"
        class="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-secondary-400"
      />
      <InputTextCore
        v-model="query"
        :placeholder="searchLabel"
        :pt="{ root: { 'aria-label': searchLabel, class: 'filter-search' } }"
        autocomplete="off"
      />
      <button
        v-if="query"
        type="button"
        aria-label="Borrar búsqueda"
        class="absolute right-2 top-1/2 -translate-y-1/2 rounded-pill p-1 text-secondary-400 cursor-pointer hover:text-secondary-900"
        @click="query = ''"
      >
        <HeroCore :path="mdiClose" class="size-3.5" />
      </button>
    </div>

    <div class="-mx-2">
      <ProgramFilterRow
        v-for="option in visible"
        :key="option.id"
        :label="option.label"
        :count="option.count"
        :checked="selected.includes(option.id)"
        @toggle="$emit('toggle', option.id)"
      />
    </div>

    <p v-if="!matches.length" class="font-body text-small text-secondary-500">
      {{ query.trim() ? "Sin coincidencias" : "No hay opciones disponibles" }}
    </p>

    <button
      v-if="!query.trim() && (hidden > 0 || (expanded && collapsible))"
      type="button"
      class="mt-2 font-body text-small font-semibold text-primary-500 cursor-pointer hover:opacity-70"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      {{ expanded ? "Ver menos" : `Ver ${hidden} más` }}
    </button>
  </div>
</template>
