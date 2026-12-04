<script setup lang="ts">
/** Barras del editor: formato, opciones de tabla y formulario de enlace. */
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import type { Editor } from "@tiptap/vue-3";
import {
  mdiFormatClear,
  mdiFormatColorHighlight,
  mdiFormatColorText,
  mdiFullscreen,
  mdiFullscreenExit,
  mdiLink,
  mdiLinkOff,
  mdiRedo,
  mdiTable,
  mdiUndo,
} from "@mdi/js";
import HeroCore from "../hero/index.vue";
import SelectCore from "../select/index.vue";
import { safeHref } from "@/shared/utils/safe-url";
import { RICH_COLORS, RICH_HIGHLIGHTS } from "@/shared/utils/rich-text";
import { aligns, blockOptions, createBlocks, createMarks, createTableTools, fontOptions, lineOptions, sizeOptions } from "./toolbar-config";

const props = defineProps<{ editor: Editor | undefined; disabled?: boolean; fullscreen: boolean; root: HTMLElement | null }>();
const emit = defineEmits<{ "toggle-fullscreen": [] }>();

const is = (name: string, attrs?: Record<string, unknown>) => props.editor?.isActive(name, attrs) ?? false;
const chain = () => props.editor?.chain().focus();

const blockValue = () => {
  for (const level of [2, 3, 4]) if (is("heading", { level })) return String(level);
  return "p";
};
const setBlock = (value: string | number | null) => {
  if (value === "p" || value === null) chain()?.setParagraph().run();
  else chain()?.setHeading({ level: Number(value) as 2 | 3 | 4 }).run();
};

const clean = (v: unknown) => String(v ?? "").replace(/^["']|["']$/g, "");
const fontValue = () => clean(props.editor?.getAttributes("textStyle").fontFamily);
const sizeValue = () => clean(props.editor?.getAttributes("textStyle").fontSize);
const lineValue = () => clean(props.editor?.getAttributes("textStyle").lineHeight);
// `showClear` del select emite null: equivale a quitar el formato.
const setFont = (v: string | number | null) => (v ? chain()?.setFontFamily(String(v)).run() : chain()?.unsetFontFamily().run());
const setSize = (v: string | number | null) => (v ? chain()?.setFontSize(String(v)).run() : chain()?.unsetFontSize().run());
const setLine = (v: string | number | null) => (v ? chain()?.setLineHeight(String(v)).run() : chain()?.unsetLineHeight().run());

// Colores: paleta fija + selector libre. `#rrggbb` validado antes de aplicar.
const menu = ref<"color" | "highlight" | "table" | null>(null);
const HEX = /^#[0-9a-f]{6}$/i;
const applyColor = (kind: "color" | "highlight", value: string | null) => {
  if (value && !HEX.test(value)) return;
  if (kind === "color") (value ? chain()?.setColor(value) : chain()?.unsetColor())?.run();
  else (value ? chain()?.setBackgroundColor(value) : chain()?.unsetBackgroundColor())?.run();
  menu.value = null;
};
const onDocClick = (e: MouseEvent) => {
  if (menu.value && props.root && !props.root.contains(e.target as Node)) menu.value = null;
};
onMounted(() => document.addEventListener("click", onDocClick));
onBeforeUnmount(() => document.removeEventListener("click", onDocClick));

const marks = createMarks(is, chain);
const blocks = createBlocks(is, chain);
const tableTools = createTableTools(chain);

// Tabla: se inserta con filas/columnas acotadas; dentro de una tabla aparece su barra.
const tableRows = ref(3);
const tableCols = ref(3);
const clamp = (n: number, max: number) => Math.min(max, Math.max(1, Math.floor(Number(n)) || 1));
const insertTable = () => {
  chain()?.insertTable({ rows: clamp(tableRows.value, 12), cols: clamp(tableCols.value, 6), withHeaderRow: true }).run();
  menu.value = null;
};

// Enlace: barra propia en vez de `window.prompt` (se valida y se muestra el error).
const linkOpen = ref(false);
const linkUrl = ref("");
const linkError = ref("");
const linkInput = ref<HTMLInputElement | null>(null);
const openLink = async () => {
  linkUrl.value = (props.editor?.getAttributes("link").href as string | undefined) ?? "";
  linkError.value = "";
  linkOpen.value = true;
  await nextTick();
  linkInput.value?.focus();
};
const closeLink = () => {
  linkOpen.value = false;
  chain()?.run();
};
const applyLink = () => {
  const href = safeHref(linkUrl.value);
  if (!href) {
    linkError.value = "Usa https://…, mailto:, tel: o una ruta como /contact.";
    return;
  }
  // Una ruta del propio sitio abre en la misma pestaña; el resto, en una nueva.
  const attrs = href.startsWith("/") ? { href, target: null, rel: null } : { href, target: "_blank", rel: "noopener noreferrer" };
  chain()?.extendMarkRange("link").setLink(attrs).run();
  linkOpen.value = false;
};
const removeLink = () => {
  chain()?.extendMarkRange("link").unsetLink().run();
  linkOpen.value = false;
};
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-1 gap-y-1 border-b border-line bg-surface-page px-2 py-1.5" role="toolbar" aria-label="Formato del texto">
    <SelectCore class="rt-sel w-36" :model-value="blockValue()" :options="blockOptions" option-label="label" option-value="value" aria-label="Estilo de párrafo" :disabled="disabled" @update:model-value="setBlock" />
    <SelectCore class="rt-sel w-44" :model-value="fontValue() || null" :options="fontOptions" option-label="label" option-value="value" placeholder="Tipo de letra" aria-label="Tipo de letra" show-clear :disabled="disabled" @update:model-value="setFont" />
    <SelectCore class="rt-sel w-28" :model-value="sizeValue() || null" :options="sizeOptions" option-label="label" option-value="value" placeholder="Tamaño" aria-label="Tamaño de letra" show-clear :disabled="disabled" @update:model-value="setSize" />
    <SelectCore class="rt-sel w-32" :model-value="lineValue() || null" :options="lineOptions" option-label="label" option-value="value" placeholder="Interlineado" aria-label="Interlineado" show-clear :disabled="disabled" @update:model-value="setLine" />

    <span class="rt-sep" aria-hidden="true" />

    <button v-for="b in marks" :key="b.label" v-tooltip.top="b.label" type="button" class="rt-btn" :class="{ 'rt-btn--on': b.active() }" :aria-label="b.label" :aria-pressed="b.active()" :disabled="disabled" @click="b.run()">
      <HeroCore :path="b.icon" :size="18" />
    </button>

    <span class="relative">
      <button v-tooltip.top="'Color del texto'" type="button" class="rt-btn" aria-label="Color del texto" aria-haspopup="true" :aria-expanded="menu === 'color'" :disabled="disabled" @click="menu = menu === 'color' ? null : 'color'">
        <HeroCore :path="mdiFormatColorText" :size="18" />
      </button>
      <div v-if="menu === 'color'" class="rt-menu" role="menu">
        <button v-for="c in RICH_COLORS" :key="c" type="button" class="rt-swatch" :style="{ background: c }" :aria-label="`Color ${c}`" @click="applyColor('color', c)" />
        <label class="rt-custom">Otro <input type="color" aria-label="Color personalizado" @input="applyColor('color', ($event.target as HTMLInputElement).value)" /></label>
        <button type="button" class="rt-reset" @click="applyColor('color', null)">Quitar color</button>
      </div>
    </span>
    <span class="relative">
      <button v-tooltip.top="'Resaltado'" type="button" class="rt-btn" aria-label="Resaltado" aria-haspopup="true" :aria-expanded="menu === 'highlight'" :disabled="disabled" @click="menu = menu === 'highlight' ? null : 'highlight'">
        <HeroCore :path="mdiFormatColorHighlight" :size="18" />
      </button>
      <div v-if="menu === 'highlight'" class="rt-menu" role="menu">
        <button v-for="c in RICH_HIGHLIGHTS" :key="c" type="button" class="rt-swatch" :style="{ background: c }" :aria-label="`Resaltado ${c}`" @click="applyColor('highlight', c)" />
        <label class="rt-custom">Otro <input type="color" aria-label="Resaltado personalizado" @input="applyColor('highlight', ($event.target as HTMLInputElement).value)" /></label>
        <button type="button" class="rt-reset" @click="applyColor('highlight', null)">Quitar resaltado</button>
      </div>
    </span>

    <span class="rt-sep" aria-hidden="true" />

    <button v-for="a in aligns" :key="a.value" v-tooltip.top="a.label" type="button" class="rt-btn" :class="{ 'rt-btn--on': is('paragraph', { textAlign: a.value }) || is('heading', { textAlign: a.value }) }" :aria-label="a.label" :disabled="disabled" @click="chain()?.setTextAlign(a.value).run()">
      <HeroCore :path="a.icon" :size="18" />
    </button>

    <span class="rt-sep" aria-hidden="true" />

    <button v-for="b in blocks" :key="b.label" v-tooltip.top="b.label" type="button" class="rt-btn" :class="{ 'rt-btn--on': b.active() }" :aria-label="b.label" :aria-pressed="b.active()" :disabled="disabled" @click="b.run()">
      <HeroCore :path="b.icon" :size="18" />
    </button>

    <span class="relative">
      <button v-tooltip.top="'Insertar tabla'" type="button" class="rt-btn" :class="{ 'rt-btn--on': is('table') }" aria-label="Insertar tabla" aria-haspopup="true" :aria-expanded="menu === 'table'" :disabled="disabled" @click="menu = menu === 'table' ? null : 'table'">
        <HeroCore :path="mdiTable" :size="18" />
      </button>
      <form v-if="menu === 'table'" class="rt-menu rt-menu--end" @submit.prevent="insertTable">
        <label class="rt-custom">Filas <input v-model.number="tableRows" type="number" min="1" max="12" class="w-14 rounded-adm-sm border border-line px-1 py-0.5" aria-label="Filas" /></label>
        <label class="rt-custom">Columnas <input v-model.number="tableCols" type="number" min="1" max="6" class="w-14 rounded-adm-sm border border-line px-1 py-0.5" aria-label="Columnas" /></label>
        <button type="submit" class="rounded-adm-sm bg-primary-500 px-3 py-1 text-adm-sm font-semibold text-white">Insertar</button>
      </form>
    </span>

    <span class="rt-sep" aria-hidden="true" />

    <button v-tooltip.top="'Enlace'" type="button" class="rt-btn" :class="{ 'rt-btn--on': is('link') }" aria-label="Enlace" :aria-pressed="is('link')" :disabled="disabled" @click="openLink">
      <HeroCore :path="mdiLink" :size="18" />
    </button>
    <button v-if="is('link')" v-tooltip.top="'Quitar enlace'" type="button" class="rt-btn" aria-label="Quitar enlace" :disabled="disabled" @click="removeLink">
      <HeroCore :path="mdiLinkOff" :size="18" />
    </button>
    <button v-tooltip.top="'Quitar todo el formato'" type="button" class="rt-btn" aria-label="Quitar todo el formato" :disabled="disabled" @click="chain()?.unsetAllMarks().clearNodes().run()">
      <HeroCore :path="mdiFormatClear" :size="18" />
    </button>

    <span class="ml-auto flex items-center gap-1">
      <button v-tooltip.top="fullscreen ? 'Salir de pantalla completa (Esc)' : 'Pantalla completa'" type="button" class="rt-btn" :aria-label="fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'" :aria-pressed="fullscreen" @click="emit('toggle-fullscreen')">
        <HeroCore :path="fullscreen ? mdiFullscreenExit : mdiFullscreen" :size="18" />
      </button>
      <button v-tooltip.top="'Deshacer'" type="button" class="rt-btn" aria-label="Deshacer" :disabled="disabled || !editor?.can().undo()" @click="chain()?.undo().run()">
        <HeroCore :path="mdiUndo" :size="18" />
      </button>
      <button v-tooltip.top="'Rehacer'" type="button" class="rt-btn" aria-label="Rehacer" :disabled="disabled || !editor?.can().redo()" @click="chain()?.redo().run()">
        <HeroCore :path="mdiRedo" :size="18" />
      </button>
    </span>
  </div>

  <div v-if="is('table')" class="flex flex-wrap items-center gap-1 border-b border-line bg-surface-page px-2 py-1.5" role="toolbar" aria-label="Opciones de la tabla">
    <button v-for="t in tableTools" :key="t.label" v-tooltip.top="t.label" type="button" class="rt-btn" :aria-label="t.label" :disabled="disabled" @click="t.run()">
      <HeroCore :path="t.icon" :size="18" />
    </button>
  </div>

  <form v-if="linkOpen" class="flex flex-wrap items-center gap-2 border-b border-line bg-surface-page px-2 py-1.5" @submit.prevent="applyLink">
    <input ref="linkInput" v-model="linkUrl" type="text" inputmode="url" autocomplete="off" placeholder="https://… o /contact" aria-label="Dirección del enlace" class="min-w-48 flex-1 rounded-adm-sm border border-line bg-white px-2 py-1 text-adm-sm outline-none focus:border-primary-500" @keydown.esc.prevent="closeLink" />
    <button type="submit" class="rounded-adm-sm bg-primary-500 px-3 py-1 text-adm-sm font-semibold text-white">Aplicar</button>
    <button type="button" class="rounded-adm-sm px-2 py-1 text-adm-sm text-secondary-500 hover:bg-line" @click="closeLink">Cancelar</button>
    <p v-if="linkError" class="w-full text-adm-sm text-red-600" role="alert">{{ linkError }}</p>
  </form>
</template>

<style scoped src="./rich-text-toolbar.css"></style>
