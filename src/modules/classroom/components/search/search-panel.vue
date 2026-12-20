<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiAlertCircleOutline, mdiKeyboardReturn, mdiMagnify } from "@mdi/js";
import { AulaSkeleton } from "../ui";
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
  /** Resultado resaltado por el teclado o el puntero. */
  active: SearchItem | null;
  /** El índice se está armando: aún no hay resultados fiables. */
  loading?: boolean;
  /** El índice no se pudo armar. */
  failed?: boolean;
}>();

const emit = defineEmits<{
  select: [item: SearchItem];
  suggest: [suggestion: string];
  hover: [item: SearchItem];
  retry: [];
}>();
</script>

<template>
  <div
    class="absolute top-12 bg-surface-paper border border-line rounded-adm-lg shadow-lg z-9999 overflow-hidden"
    :class="
      compact ? 'left-0 right-0' : 'right-0 w-120 max-w-[calc(100vw-2rem)] max-md:fixed max-md:inset-x-4 max-md:top-16 max-md:w-auto max-md:max-w-none'
    "
  >
    <!-- Estado 1: todavía no se escribió nada útil. -->
    <div v-if="query.trim().length < 2" class="px-4.5 py-4">
      <p
        class="mb-2 font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
      >
        Busca por
      </p>
      <p class="mb-4 text-adm-base leading-relaxed text-secondary-500">
        {{ helpText }}
      </p>
      <template v-if="suggestions.length">
        <p
          class="mb-2 font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
        >
          Sugerencias
        </p>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="suggestion in suggestions"
            :key="suggestion"
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-line bg-surface-page px-3 py-1.5 text-adm-sm text-secondary-900 transition-colors hover:border-primary-500 hover:text-primary-500"
            @click="emit('suggest', suggestion)"
          >
            <HeroCore :path="mdiMagnify" class="size-3.5 text-secondary-400" />
            {{ suggestion }}
          </button>
        </div>
      </template>
    </div>

    <!-- Armando el índice: sin esto saldría «Sin resultados» por error. -->
    <div v-else-if="loading" class="px-4 py-3" aria-busy="true">
      <p class="mb-2 text-adm-sm text-secondary-500">Buscando…</p>
      <AulaSkeleton kind="table" :rows="3" />
    </div>

    <div v-else-if="failed && !results.length" class="px-4.5 py-6 text-center">
      <span
        class="mx-auto mb-3 inline-flex size-10 items-center justify-center rounded-full bg-surface-cream"
      >
        <HeroCore
          :path="mdiAlertCircleOutline"
          class="size-5 text-secondary-400"
        />
      </span>
      <p class="text-adm-md font-semibold text-secondary-900">
        No pudimos cargar el buscador
      </p>
      <button
        type="button"
        class="mt-2 cursor-pointer text-adm-base font-semibold text-primary-500 underline"
        @click="emit('retry')"
      >
        Reintentar
      </button>
    </div>

    <div v-else class="max-h-105 overflow-y-auto">
      <template v-for="[group, list] in results" :key="group">
        <!--
          ⚠️ SIN el nombre de la tabla que el diseño pone al lado
          (`ALUMNOS · STUDENTS`): es una anotación del mockup para quien
          construye. Al usuario no le dice nada y encima está en inglés.
        -->
        <p
          class="bg-surface-page px-4 pt-2.5 pb-1.5 font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
        >
          {{ group }}
        </p>
        <button
          v-for="(item, index) in list"
          :key="`${group}-${index}`"
          type="button"
          class="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors"
          :class="item === active ? 'bg-accent-soft' : ''"
          :data-active="item === active"
          @mousemove="emit('hover', item)"
          @click="emit('select', item)"
        >
          <span
            class="inline-flex size-9 shrink-0 items-center justify-center rounded-adm-sm"
            :class="
              item === active
                ? 'bg-surface-paper text-primary-500'
                : 'bg-surface-cream text-secondary-500'
            "
          >
            <HeroCore :path="item.icon" class="size-4.5" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-adm-md font-semibold text-secondary-900 truncate">
              {{ item.label }}
            </p>
            <p class="text-adm-sm text-secondary-500 truncate">
              {{ item.meta }}
            </p>
          </div>
          <!-- La tecla que abre el resultado resaltado. -->
          <HeroCore
            v-if="item === active"
            :path="mdiKeyboardReturn"
            class="size-4 shrink-0 text-primary-500"
          />
        </button>
      </template>

      <!-- Sin resultados: el diseño repite la ayuda, no deja el hueco. -->
      <div v-if="!results.length" class="px-4.5 py-6 text-center">
        <span
          class="mx-auto mb-3 inline-flex size-10 items-center justify-center rounded-full bg-surface-cream"
        >
          <HeroCore :path="mdiMagnify" class="size-5 text-secondary-400" />
        </span>
        <p class="text-adm-md font-semibold text-secondary-900">
          Sin resultados para «{{ query.trim() }}»
        </p>
        <p class="mt-1.5 text-adm-base text-secondary-500">
          {{ helpText }}
        </p>
      </div>
    </div>

    <!-- Atajos de teclado, solo donde hay teclado -->
    <p
      v-if="results.length && query.trim().length >= 2"
      class="hidden items-center gap-3 border-t border-line bg-surface-page px-4 py-2 font-mono text-adm-xs text-secondary-400 md:flex"
    >
      <span>↑↓ navegar</span>
      <span>↵ abrir</span>
      <span>esc cerrar</span>
    </p>
  </div>
</template>
