<script setup lang="ts">
/** Preguntas frecuentes de Contacto: ficha de ayuda y acordeón (una abierta a la vez). */
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { toRichHtml } from '@/shared/utils/rich-text'
import { vEnter } from './enter'

defineProps<{
  faqs: readonly { id: number | string; question: string; answer: string }[]
  whatsappHref: string | null
}>()
defineEmits<{ ask: [] }>()

/* `/contact#faqs`: la sección solo existe cuando las preguntas ya llegaron. */
const route = useRoute()
const section = ref<HTMLElement | null>(null)
const jump = () => {
  if (route.hash === '#faqs') void nextTick(() => section.value?.scrollIntoView({ behavior: 'smooth' }))
}
onMounted(jump)
watch(() => route.hash, jump)
</script>

<template>
  <section id="faqs" ref="section" class="ct-faq">
    <div class="wrap">
      <header v-enter class="fq-help">
        <svg class="fq-art" viewBox="0 0 220 140" aria-hidden="true"><g class="q"><path d="M20 16h100v70H66l-24 22V86H20z" /><text x="70" y="68">?</text></g><g class="a"><path d="M104 56h96v62h-14v18l-22-18h-60z" /><path class="ok" pathLength="1" d="M132 88l13 13 27-27" /></g></svg>
        <h2>Resolvemos tus dudas antes de matricularte.</h2>
        <p>¿No está la tuya? Pregúntanos directamente.</p>
        <a v-if="whatsappHref" class="btn white" :href="whatsappHref" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8.500 19zM9 9c0 3 3 6 6 6l1-1.500-2.200-1-1 1c-1.300-.5-2.300-1.500-2.800-2.800l1-1-1-2.200z" /></svg>
          Preguntar por WhatsApp
        </a>
        <button v-else type="button" class="btn white" @click="$emit('ask')">Escribir mi pregunta</button>
      </header>
      <div class="fq-list">
        <details v-for="(faq, i) in faqs" :key="faq.id" v-enter="i" name="faq" :open="i === 0">
          <summary><span>{{ faq.question }}</span><i aria-hidden="true" /></summary>
          <!-- eslint-disable-next-line vue/no-v-html -- HTML del panel, saneado por toRichHtml -->
          <div class="fq-a" v-html="toRichHtml(faq.answer)" />
        </details>
      </div>
    </div>
  </section>
</template>
