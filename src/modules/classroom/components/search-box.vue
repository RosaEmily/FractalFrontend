<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, computed } from "vue";
import { useRouter } from "vue-router";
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
const { helpText, placeholder, suggestions, results, ensureLoaded } =
  useSearchBox(query);

const openPanel = () => {
  open.value = true;
  void ensureLoaded();
};

const boxRef = ref<HTMLElement | null>(null);
const panelComp = ref<{ $el: HTMLElement } | null>(null);
const panelRef = computed(() => panelComp.value?.$el ?? null);
useClickOutsideMulti([boxRef, panelRef], () => (open.value = false));

const go = (item: SearchItem) => {
  open.value = false;
  query.value = "";
  router.push(item.to);
};

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown));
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
      class="flex items-center gap-2 px-3.5 h-9.5 rounded-pill border bg-surface-page transition-colors"
      :class="open ? 'border-primary-500' : 'border-line'"
      @focusin="openPanel"
      @click="focusInput"
    >
      <HeroCore
        :path="mdiMagnify"
        class="size-4 shrink-0"
        :class="open ? 'text-primary-500' : 'text-secondary-400'"
      />
      <InputTextCore
        ref="inputRef"
        v-model="query"
        :class="['field-bare', props.compact ? 'w-full' : 'w-56 xl:w-72']"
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
        title="Limpiar la búsqueda"
        @click="clearQuery"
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
        @select="go"
        @suggest="query = $event"
      />
    </transition>
  </div>
</template>
