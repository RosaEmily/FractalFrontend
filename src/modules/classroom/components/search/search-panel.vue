<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiChevronRight } from "@mdi/js";
import type { SearchItem, SearchResults } from "./search-index";

/*
 * ⚠️ El panel se abre al ENFOCAR, no a los 2 caracteres. Antes el `v-if`
 * exigía `length >= 2`, así que al hacer clic no pasaba nada: ni la ayuda
 * de qué se puede buscar ni las sugerencias del diseño (notify.jsx:183)
 * llegaban a montarse, y tampoco el "Sin resultados".
 */
defineProps<{
  compact: boolean;
  query: string;
  results: SearchResults;
  suggestions: string[];
  helpText: string;
}>();

const emit = defineEmits<{
  select: [item: SearchItem];
  suggest: [suggestion: string];
}>();
</script>

<template>
  <div
    class="absolute top-12 bg-surface-paper border border-line rounded-adm-lg shadow-lg z-9999 overflow-hidden"
    :class="
      compact ? 'left-0 right-0' : 'right-0 w-100 max-w-[calc(100vw-2rem)]'
    "
  >
    <!-- Estado 1: todavía no se escribió nada útil. -->
    <div v-if="query.trim().length < 2" class="px-4.5 py-4">
      <p
        class="mb-2.5 font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
      >
        Busca por
      </p>
      <p class="mb-3 text-adm-base leading-relaxed text-secondary-500">
        {{ helpText }}
      </p>
      <div v-if="suggestions.length" class="flex flex-wrap gap-1.5">
        <button
          v-for="suggestion in suggestions"
          :key="suggestion"
          type="button"
          class="cursor-pointer rounded-pill border border-line bg-surface-page px-2.5 py-1 text-adm-sm text-secondary-500"
          @click="emit('suggest', suggestion)"
        >
          {{ suggestion }}
        </button>
      </div>
    </div>

    <div v-else class="max-h-105 overflow-y-auto">
      <template v-for="[group, list] in results" :key="group">
        <!--
          Fondo y línea arriba como el diseño (notify.jsx:203).

          ⚠️ SIN el nombre de la tabla que el diseño pone al lado
          (`ALUMNOS · STUDENTS`): es una anotación del mockup para quien
          construye, igual que `COURSE_EVALUATIONS.MAX_SCORE`. Al usuario
          no le dice nada y encima está en inglés.
        -->
        <p
          class="border-t border-line-soft bg-surface-page px-4 pt-2.5 pb-1.5 font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
        >
          {{ group }}
        </p>
        <button
          v-for="(item, index) in list"
          :key="`${group}-${index}`"
          type="button"
          class="adm-row w-full flex items-center gap-2.75 px-4 py-2.75 text-left cursor-pointer"
          @click="emit('select', item)"
        >
          <HeroCore
            :path="item.icon"
            class="size-4.5 text-secondary-400 shrink-0"
          />
          <div class="min-w-0 flex-1">
            <p class="text-adm-md font-semibold text-secondary-900 truncate">
              {{ item.label }}
            </p>
            <p class="text-adm-sm text-secondary-400 truncate">
              {{ item.meta }}
            </p>
          </div>
          <!-- El chevron dice que la fila NAVEGA, no que se selecciona. -->
          <HeroCore
            :path="mdiChevronRight"
            class="size-4 shrink-0 text-secondary-400"
          />
        </button>
      </template>

      <!-- Sin resultados: el diseño repite la ayuda, no deja el hueco. -->
      <div v-if="!results.length" class="px-4.5 py-5.5 text-center">
        <p class="text-adm-md font-semibold text-secondary-900">
          Sin resultados para «{{ query.trim() }}»
        </p>
        <p class="mt-1.5 text-adm-base text-secondary-500">
          {{ helpText }}
        </p>
      </div>
    </div>
  </div>
</template>
