<script setup lang="ts">
/**
 * Editor de texto enriquecido (Tiptap/ProseMirror). Entrega y recibe HTML.
 *
 * Seguridad, en tres capas:
 *  1. El documento solo admite los nodos y marcas del esquema de abajo: lo que
 *     se pegue desde Word o una web (scripts, imágenes, iframes, estilos
 *     ajenos) no existe en el esquema y se descarta.
 *  2. Los enlaces se validan con `safeHref` (sin `javascript:`).
 *  3. La API vuelve a sanear al guardar (`HtmlSanitizer`) y el visitante lo
 *     pinta tras `sanitizeRichHtml`. El editor nunca usa `v-html`.
 *
 * Lo que se habilite aquí debe estar también en la lista blanca de ambos
 * sanitizers (`utils/rich-text.ts` y `HtmlSanitizer.php`), o se perdería al guardar.
 * El valor viejo en Markdown se convierte al abrirlo (`toRichHtml`).
 */
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { EditorContent, useEditor } from "@tiptap/vue-3";
import LabelCore from "../label/index.vue";
import MessageCore from "../message/index.vue";
import RichTextToolbar from "./toolbar.vue";
import { buildExtensions } from "./extensions";
import { sanitizeRichHtml, toRichHtml } from "@/shared/utils/rich-text";
import type { RichTextCoreProps } from "./type";

const props = withDefaults(defineProps<RichTextCoreProps>(), { minHeight: 260, placeholder: "Escribe el contenido de la página…" });
const model = defineModel<string | null>({ default: null });

/** Aviso cuando al pegar se descartó algo (scripts, eventos, estilos o etiquetas no permitidos). */
const notice = ref("");
let noticeTimer: ReturnType<typeof setTimeout> | undefined;
const showNotice = (text: string) => {
  notice.value = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (notice.value = ""), 6000);
};
const textOf = (html: string) => new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";

const lastEmitted = ref<string>(model.value ?? "");

const editor = useEditor({
  extensions: buildExtensions(props.placeholder),
  content: toRichHtml(model.value),
  editable: !props.disabled,
  editorProps: {
    attributes: { class: "rt-content", "aria-label": props.label ?? "Contenido" },
    // Capa 0: lo pegado se sanea ANTES de entrar al documento.
    transformPastedHTML: (html) => {
      const safe = sanitizeRichHtml(html);
      if (textOf(safe).trim() !== textOf(html).trim() || /<(script|iframe|object|embed|form|style)|\son\w+\s*=|javascript:/i.test(html)) {
        showNotice("Se eliminó contenido no permitido del texto pegado (scripts, código o elementos no admitidos).");
      }
      return safe;
    },
    // Lo pegado como texto plano nunca se interpreta como HTML.
    transformPastedText: (text) => text,
  },
  onUpdate: ({ editor: e }) => {
    const html = e.isEmpty ? "" : e.getHTML();
    lastEmitted.value = html;
    model.value = html;
  },
});

// Cambios externos (carga del registro, reset): se reflejan sin pisar lo que se está escribiendo.
watch(
  () => model.value,
  (value) => {
    const next = value ?? "";
    if (!editor.value || next === lastEmitted.value) return;
    lastEmitted.value = next;
    editor.value.commands.setContent(toRichHtml(next), { emitUpdate: false });
  },
);
watch(
  () => props.disabled,
  (disabled) => editor.value?.setEditable(!disabled),
);

const rootEl = ref<HTMLElement | null>(null);
const fullscreen = ref(false);
const toggleFullscreen = () => (fullscreen.value = !fullscreen.value);
watch(fullscreen, (on) => {
  document.body.style.overflow = on ? "hidden" : "";
});
const onKey = (e: KeyboardEvent) => {
  if (e.key === "Escape" && fullscreen.value) fullscreen.value = false;
};
onMounted(() => document.addEventListener("keydown", onKey));
onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKey);
  document.body.style.overflow = "";
  clearTimeout(noticeTimer);
  editor.value?.destroy();
});
</script>

<template>
  <div ref="rootEl" :class="fullscreen ? 'rt-full' : ''">
    <LabelCore v-if="label" :text="label" :required="required" :hint="hintLabel" />

    <div
      class="rt rounded-adm-sm border bg-white transition-colors focus-within:border-primary-500"
      :class="invalid || messageError ? 'border-red-500' : 'border-line'"
    >
      <RichTextToolbar :editor="editor" :disabled="disabled" :fullscreen="fullscreen" :root="rootEl" @toggle-fullscreen="toggleFullscreen" />

      <EditorContent :editor="editor" class="rt-area" :style="fullscreen ? undefined : { minHeight: `${minHeight}px` }" />
      <div class="flex justify-end gap-3 border-t border-line bg-surface-page px-3 py-1 text-adm-sm text-secondary-400" aria-live="off">
        <span>{{ editor?.storage.characterCount.words() ?? 0 }} palabras</span>
        <span>{{ editor?.storage.characterCount.characters() ?? 0 }} caracteres</span>
      </div>
    </div>

    <p v-if="notice" class="mt-1 text-adm-sm text-amber-700" role="status">{{ notice }}</p>
    <MessageCore v-if="messageError" :text="messageError" severity="error" variant="simple" />
  </div>
</template>

<style scoped src="./rich-text.css"></style>
