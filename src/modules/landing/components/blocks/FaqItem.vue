<script setup lang="ts">
/**
 * Una pregunta frecuente (acordeón). Compartida por la página de contacto de
 * la landing y la vista previa del panel (Sitio web → FAQ).
 */
import { computed } from "vue";
import { toRichHtml } from "@/shared/utils/rich-text";

const props = defineProps<{ question: string; answer: string; open: boolean }>();

/** La respuesta es HTML del editor del panel (o texto antiguo): se sanea antes de pintarla. */
const html = computed(() => toRichHtml(props.answer));
defineEmits<{ (e: "toggle"): void }>();
</script>

<template>
  <div
    class="bg-surface-paper rounded-lg px-6 py-5 transition-all duration-200"
    :class="open ? 'border border-primary-500 shadow-sm' : 'border border-line'"
  >
    <button
      type="button"
      class="w-full flex items-center justify-between gap-4 text-left"
      :aria-expanded="open"
      @click="$emit('toggle')"
    >
      <span class="font-display text-[1.0625rem] font-semibold text-secondary-900 tracking-tight">{{ question }}</span>
      <span
        class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-250"
        :class="open ? 'bg-primary-500 text-white rotate-45' : 'bg-surface-page text-secondary-900 border border-line'"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 5V19M5 12H19" />
        </svg>
      </span>
    </button>
    <div
      v-if="open"
      class="font-body text-[0.906rem] text-secondary-500 leading-relaxed mt-3.5 max-w-3xl space-y-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1 [&_blockquote]:border-l-4 [&_blockquote]:border-line [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:font-display [&_h2]:text-[1.125rem] [&_h2]:font-bold [&_h2]:text-secondary-900 [&_h3]:font-display [&_h3]:font-bold [&_h3]:text-secondary-900 [&_h4]:font-bold [&_h4]:text-secondary-900 [&_a]:text-primary-500 [&_a]:underline [&_strong]:text-secondary-900 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-line [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_td]:border [&_td]:border-line [&_td]:px-2 [&_td]:py-1 [&_td>p]:m-0 [&_th>p]:m-0"
      v-html="html"
    />
  </div>
</template>
