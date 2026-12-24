<script setup lang="ts">
import { ref, computed, watch, nextTick } from "vue";
import { useEventListener } from "@/shared/composables/useEventListener";
import { useRouter, type RouteLocationPathRaw } from "vue-router";
import { HeroCore, InputTextCore } from "@/shared/components";
import { useClickOutsideMulti } from "@/shared/composables/useClickOutside";
import { mdiMagnify, mdiClose } from "@mdi/js";
import { useSearchBox } from "../composables/useSearchBox";
import SearchPanel from "./search/search-panel.vue";
import type { SearchItem } from "./search/search-index";

const router = useRouter();

/**
 * `compact`: el buscador ocupa TODO el ancho disponible en vez del campo fijo
 * de la topbar, y el panel se ancla a la izquierda. Es lo que el diseño usa en
 * la página de búsqueda (`AulaSearchBox compact`).
 */
const props = withDefaults(defineProps<{ compact?: boolean }>(), {
  compact: false,
});

const query = ref("");
const open = ref(false);
const inputRef = ref<{ $el: HTMLElement } | null>(null);

const clearQuery = () => {
  query.value = "";
  open.value = false;
};

/**
 * Atajo `/` del diseño: enfoca el buscador desde cualquier pantalla del aula.
 *
 * ⚠️ Se ignora mientras se escribe en otro campo, o teclear una fecha o un tema
 * con una barra robaría el foco a mitad de palabra.
 */
const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }

  const target = event.target as HTMLElement | null;
  const tag = target?.tagName;

  if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) {
    return;
  }

  const input = nativeInput();

  if (!input) return;

  event.preventDefault();
  input.focus();
  open.value = true;
};

/**
 * El `<input>` real dentro de `InputTextCore`.
 *
 * ⚠️ El componente envuelve al de PrimeVue en un `<div>`, así que `$el` NO es
 * el input: hay que bajar a buscarlo.
 */
const nativeInput = (): HTMLInputElement | null =>
  inputRef.value?.$el instanceof HTMLInputElement
    ? inputRef.value.$el
    : (inputRef.value?.$el?.querySelector("input") ?? null);

/**
 * Un clic en cualquier punto de la píldora enfoca el campo.
 *
 * El `<input>` no ocupa toda la caja —a su lado están la lupa y la tecla `/`—,
 * así que sin esto un clic en esos huecos no hacía nada.
 */
const focusInput = (event: MouseEvent) => {
  // Un clic en la X de limpiar tiene su propio handler: no robarle el foco.
  if ((event.target as HTMLElement)?.closest("button")) return;

  nativeInput()?.focus();
};
const {
  helpText,
  placeholder,
  suggestions,
  results,
  ensureLoaded,
  indexLoading,
  indexFailed,
  retryIndex,
} = useSearchBox(query);

/*
 * Navegación con teclado como en los buscadores profesionales: ↑/↓ recorren los
 * resultados, Enter abre el resaltado y Esc cierra. El índice vuelve a 0 con
 * cada búsqueda nueva para que Enter siempre abra el mejor resultado.
 */
const flat = computed(() => results.value.flatMap(([, list]) => list));
const activeIndex = ref(0);
const activeItem = computed(() => flat.value[activeIndex.value] ?? null);
watch(query, () => (activeIndex.value = 0));

const onInputKey = (event: KeyboardEvent) => {
  if (event.key === "Escape") {
    open.value = false;
    nativeInput()?.blur();
    return;
  }

  if (!flat.value.length) return;

  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    open.value = true;
    const step = event.key === "ArrowDown" ? 1 : -1;
    activeIndex.value =
      (activeIndex.value + step + flat.value.length) % flat.value.length;
  } else if (event.key === "Enter" && open.value && activeItem.value) {
    event.preventDefault();
    go(activeItem.value);
  }
};

const openPanel = () => {
  open.value = true;
  void ensureLoaded();
};

const boxRef = ref<HTMLElement | null>(null);
const panelComp = ref<{ $el: HTMLElement } | null>(null);
const panelRef = computed(() => panelComp.value?.$el ?? null);

// Con el teclado el resaltado puede bajar fuera del panel con scroll.
watch(activeIndex, async () => {
  await nextTick();
  panelRef.value
    ?.querySelector<HTMLElement>('[data-active="true"]')
    ?.scrollIntoView({ block: "nearest" });
});
useClickOutsideMulti([boxRef, panelRef], () => (open.value = false));

const go = (item: SearchItem) => {
  open.value = false;
  query.value = "";
  // `force`: repetir el mismo resultado vuelve a posicionar la pantalla abierta.
  router.push({ ...(item.to as RouteLocationPathRaw), force: true });
};

useEventListener(window, "keydown", onKeydown);
</script>

<template>
  <div class="relative" :class="props.compact ? 'w-full' : ''">
    <!--
      ⚠️ `@focusin`, no `@focus`, y en el CONTENEDOR.

      `InputTextCore` envuelve al input de PrimeVue en un `<div>`, así que un
      `@focus` pasado al componente cae en ese div por fallthrough — y `focus`
      NO BURBUJEA, de modo que nunca se disparaba: hacer clic en el campo no
      abría el panel. `focusin` sí burbujea, y acá además cubre el clic en la
      lupa y en la tecla `/`.
    -->
    <div
      ref="boxRef"
      class="flex items-center gap-2 px-3.5 h-10 rounded-pill border transition-[background-color,border-color,box-shadow]"
      :class="
        open
          ? 'border-primary-500 bg-surface-paper shadow-sm'
          : 'border-line bg-surface-page hover:border-line-strong'
      "
      @focusin="openPanel"
      @click="focusInput"
      @keydown="onInputKey"
    >
      <HeroCore
        :path="mdiMagnify"
        class="size-4 shrink-0"
        :class="open ? 'text-primary-500' : 'text-secondary-400'"
      />
      <InputTextCore
        ref="inputRef"
        v-model="query"
        :class="['field-bare', props.compact ? 'w-full' : 'w-56 xl:w-80']"
        type="search"
        :placeholder="placeholder"
      />
      <!--
        El atajo del diseño (notify.jsx:181): la tecla se anuncia cuando el
        campo está vacío, y deja paso a la X para limpiar en cuanto se escribe.
      -->
      <button
        v-if="query"
        type="button"
        class="inline-flex shrink-0 cursor-pointer"
        v-tooltip.top="'Limpiar la búsqueda'"
        @click="clearQuery"
        aria-label="Limpiar la búsqueda"
      >
        <HeroCore :path="mdiClose" class="size-4 text-secondary-400" />
      </button>
      <span
        v-else
        class="shrink-0 rounded-[0.3125rem] border border-line px-1.5 py-px font-mono text-adm-xs text-secondary-400"
      >
        /
      </span>
    </div>

    <transition name="fade-scale">
      <SearchPanel
        v-if="open"
        ref="panelComp"
        :compact="props.compact"
        :query="query"
        :results="results"
        :suggestions="suggestions"
        :help-text="helpText"
        :loading="indexLoading"
        :failed="indexFailed"
        :active="activeItem"
        @select="go"
        @suggest="query = $event"
        @hover="activeIndex = flat.indexOf($event)"
        @retry="retryIndex"
      />
    </transition>
  </div>
</template>
