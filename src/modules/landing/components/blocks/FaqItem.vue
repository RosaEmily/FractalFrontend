<script setup lang="ts">
/**
 * Una pregunta frecuente (acordeón). Compartida por la página de contacto de
 * la landing y la vista previa del panel (Sitio web → FAQ).
 */
import { computed, useId } from "vue";
import { toRichHtml } from "@/shared/utils/rich-text";

const props = defineProps<{ question: string; answer: string; open: boolean; index?: number }>();

/** La respuesta es HTML del editor del panel (o texto antiguo): se sanea antes de pintarla. */
const html = computed(() => toRichHtml(props.answer));
defineEmits<{ (e: "toggle"): void }>();
const answerId = useId();
</script>

<template>
  <div
    class="rounded-2xl border transition-colors duration-200"
    :class="open ? 'border-accent-tint bg-accent-soft' : 'border-line bg-surface-paper hover:border-primary-500/40'"
  >
    <button
      type="button"
      class="w-full flex items-center gap-4 rounded-2xl px-5 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 md:px-6"
      :aria-expanded="open"
      :aria-controls="answerId"
      @click="$emit('toggle')"
    >
      <span
        v-if="index !== undefined"
        class="w-6 shrink-0 font-mono text-caption font-bold"
        :class="open ? 'text-primary-600' : 'text-secondary-400'"
        aria-hidden="true"
      >{{ String(index + 1).padStart(2, "0") }}</span>
      <span class="flex-1 font-display text-[1.0625rem] font-semibold text-secondary-900 tracking-tight">{{ question }}</span>
      <span
        class="size-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 motion-reduce:transition-none"
        :class="open ? 'bg-primary-500 text-white rotate-45' : 'bg-surface-page text-secondary-900 border border-line'"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 5V19M5 12H19" />
        </svg>
      </span>
    </button>
    <div
      :id="answerId"
      class="grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out motion-reduce:transition-none"
      :class="open ? 'grid-rows-[1fr] opacity-100 visible' : 'grid-rows-[0fr] opacity-0 invisible'"
    >
      <div class="overflow-hidden">
        <div class="pb-6 pr-5 md:pr-16" :class="index !== undefined ? 'pl-15 md:pl-16' : 'pl-5 md:pl-6'">
          <div
            class="font-body text-[0.906rem] text-secondary-500 leading-relaxed max-w-2xl space-y-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1 [&_blockquote]:border-l-4 [&_blockquote]:border-line [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:font-display [&_h2]:text-[1.125rem] [&_h2]:font-bold [&_h2]:text-secondary-900 [&_h3]:font-display [&_h3]:font-bold [&_h3]:text-secondary-900 [&_h4]:font-bold [&_h4]:text-secondary-900 [&_a]:text-primary-500 [&_a]:underline [&_strong]:text-secondary-900 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-line [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_td]:border [&_td]:border-line [&_td]:px-2 [&_td]:py-1 [&_td>p]:m-0 [&_th>p]:m-0"
            v-html="html"
          />
        </div>
      </div>
    </div>
  </div>
</template>
