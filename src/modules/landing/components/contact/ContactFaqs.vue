<script setup lang="ts">
/** Preguntas frecuentes de Contacto: encabezado fijo a la izquierda y acordeón a la derecha. */
import { ref } from 'vue'
import FaqItem from '../blocks/FaqItem.vue'
import LandingEyebrow from '../ui/LandingEyebrow.vue'

defineProps<{
  faqs: readonly { id: number | string; question: string; answer: string }[]
  whatsappHref: string | null
}>()

const openFaq = ref<number | null>(0)
function toggleFaq(i: number) {
  openFaq.value = openFaq.value === i ? null : i
}
</script>

<template>
  <section id="faqs" class="scroll-mt-20 bg-surface-paper border-t border-line px-6 md:px-16 py-16 md:py-24">
    <div class="mx-auto grid max-w-6xl grid-cols-1 gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
      <div class="lg:sticky lg:top-8 lg:self-start">
        <LandingEyebrow>Preguntas frecuentes</LandingEyebrow>
        <h2 class="mt-3 font-display font-bold text-[clamp(2rem,3.5vw,2.75rem)] leading-[1.05] tracking-tight text-secondary-900 text-balance">
          Resolvemos tus dudas antes de <span class="text-primary-500">matricularte</span>.
        </h2>

        <div v-if="whatsappHref" class="mt-8 rounded-2xl border border-line bg-surface-page p-6">
          <p class="font-display text-[1.0625rem] font-bold text-secondary-900">¿No encontraste tu respuesta?</p>
          <p class="mt-1 font-body text-small text-secondary-500">Un asesor te responde por WhatsApp.</p>
          <a
            :href="whatsappHref"
            target="_blank"
            rel="noopener noreferrer"
            class="mt-4 inline-flex items-center rounded-full bg-primary-500 px-5 py-2.5 font-body text-small font-semibold text-white transition-colors hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
          >Escribir por WhatsApp</a>
        </div>
      </div>

      <div class="flex flex-col gap-3">
        <FaqItem
          v-for="(faq, i) in faqs"
          :key="faq.id"
          :index="i"
          :question="faq.question"
          :answer="faq.answer"
          :open="openFaq === i"
          @toggle="toggleFaq(i)"
        />
      </div>
    </div>
  </section>
</template>
