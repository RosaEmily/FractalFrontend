<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import LandingLayout from '../layouts/LandingLayout.vue'
import FaqItem from '../components/blocks/FaqItem.vue'
import ContactIntro from '../components/blocks/ContactIntro.vue'
import type { ContactCard } from '../components/blocks/ContactIntro.vue'
import ContactMap from '../components/contact/ContactMap.vue'
import ContactForm from '../components/contact/ContactForm.vue'
import { useSiteContact } from '../composables/useSiteContact'

const openFaq = ref<number | null>(0)
function toggleFaq(i: number) {
  openFaq.value = openFaq.value === i ? null : i
}

const { email, phone, address, mailHref, telHref, whatsappHref, faqs, footer } = useSiteContact()

/* Textos del panel (Sitio web → Pie de página); lo de la derecha es el respaldo. */
const cp = computed(() => footer.value?.contactPage)
const heroEyebrow = computed(() => cp.value?.eyebrow ?? 'CONTACTO · LIMA · PERÚ')
const heroTitle = computed(() => cp.value?.title ?? 'Conversa con un')
const heroAccent = computed(() => cp.value?.titleAccent ?? 'asesor académico')
const heroDescription = computed(
  () => cp.value?.description
    ?? 'Cuéntanos sobre tu rol, experiencia y meta profesional. Te ayudamos a elegir el programa correcto y resolvemos dudas de matrícula.',
)
const formNote = computed(() => cp.value?.formNote ?? 'Te responderemos en menos de 24 horas hábiles.')

/*
 * `/contact#faqs` (enlace del pie): la sección solo existe cuando las preguntas
 * ya llegaron del panel, así que el salto se hace al aparecer, no al montar.
 * Si llegan antes de que el router resuelva el hash, el scroll lo cubre acá.
 */
const route = useRoute()
const scrollToFaqs = () =>
  nextTick(() => document.getElementById('faqs')?.scrollIntoView({ behavior: 'smooth' }))
// Datos que llegan después de montar la página (primera visita).
watch(
  () => [faqs.value.length, route.hash] as const,
  ([count, hash]) => { if (count && hash === '#faqs') scrollToFaqs() },
)
// Datos que ya estaban en caché (se llegó desde otra página): la sección existe al montar.
onMounted(() => { if (route.hash === '#faqs' && faqs.value.length) scrollToFaqs() })


/*
 * Los canales son los que cargó el panel (Sitio web → Contactos): antes estaban
 * escritos acá con una dirección de ejemplo. Un canal sin dato no se pinta.
 */
const contactCards = computed<ContactCard[]>(() => {
  const wa = whatsappHref()
  const cards: (ContactCard | null)[] = [
    email.value && mailHref.value
      ? { icon: 'mail', label: 'EMAIL', value: email.value, sub: cp.value?.emailNote ?? 'Respondemos en menos de 24h', href: mailHref.value }
      : null,
    phone.value && telHref.value
      ? { icon: 'phone', label: 'TELÉFONO', value: phone.value, sub: cp.value?.phoneNote ?? 'Lun a Vie · 9am – 7pm', href: telHref.value }
      : null,
    address.value && mapsHref.value
      ? { icon: 'pin', label: 'SEDE', value: address.value, sub: cp.value?.addressNote ?? 'Ver en el mapa', href: mapsHref.value, external: true }
      : null,
    wa && phone.value
      ? { icon: 'whatsapp', label: 'WHATSAPP', value: phone.value, sub: cp.value?.whatsappNote ?? 'Atención 24/7', href: wa, external: true }
      : null,
  ]
  return cards.filter((c): c is ContactCard => c !== null)
})

const mapsHref = computed(() =>
  address.value
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.value)}`
    : null,
)

</script>

<template>
  <LandingLayout>
    <!-- Hero + Form section -->
    <section class="bg-surface-page px-6 md:px-16 py-16 md:py-24 relative overflow-hidden">
      <!-- Decorative circle -->
      <div class="absolute -right-50 -top-1/5 w-150 h-150 rounded-full bg-accent-soft opacity-40 pointer-events-none" />

      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-16">
        <!-- Left: info + cards + map -->
        <div>
          <ContactIntro
            :eyebrow="heroEyebrow"
            :title="heroTitle"
            :accent="heroAccent"
            :description="heroDescription"
            :cards="contactCards"
          />

          <ContactMap v-if="address" :address="address" :maps-href="mapsHref" />
        </div>

        <ContactForm :form-note="formNote" />
      </div>
    </section>

    <!-- FAQ section: las preguntas del panel (Sitio web → FAQ). Sin ninguna, no hay sección. -->
    <section v-if="faqs.length" id="faqs" class="scroll-mt-20 bg-surface-paper border-t border-line px-6 md:px-16 py-24">
      <div class="text-center mb-12">
        <p class="font-mono text-caption tracking-widest uppercase text-secondary-400 mb-3">FAQ · PREGUNTAS FRECUENTES</p>
        <h2 class="font-display font-bold text-[clamp(2.25rem,4.5vw,3.25rem)] leading-[1.05] tracking-tight text-secondary-900 text-balance">
          Resolvemos tus dudas antes de matricularte.
        </h2>
      </div>

      <div class="max-w-4xl mx-auto flex flex-col gap-3">
        <FaqItem
          v-for="(faq, i) in faqs"
          :key="faq.id"
          :question="faq.question"
          :answer="faq.answer"
          :open="openFaq === i"
          @toggle="toggleFaq(i)"
        />
      </div>
    </section>
  </LandingLayout>
</template>
