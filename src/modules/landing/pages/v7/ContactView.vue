<script setup lang="ts">
import { computed, ref } from 'vue'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import PageShell from '../../components/v7/page/PageShell.vue'
import PageHead from '../../components/v7/page/PageHead.vue'
import ClosingSection from '../../components/home/ClosingSection.vue'
import ContactArt from '../../components/v7/contact/ContactArt.vue'
import ContactChannels from '../../components/v7/contact/ContactChannels.vue'
import ContactForm from '../../components/v7/contact/ContactForm.vue'
import FaqList from '../../components/v7/contact/FaqList.vue'
import { useSiteContact } from '../../composables/useSiteContact'
import { useGeneralStore } from '../../stores/useGeneralStore'
import '../../components/v7/contact/contacto.css'

const general = useGeneralStore()
const { loaded, email, phone, address, whatsappHref, faqs, footer } = useSiteContact()
const loading = computed(() => !loaded.value && !general.error)
const failed = computed(() => !loaded.value && !!general.error)
useServiceReload(() => (failed.value ? general.fetch() : undefined))

/* Textos del panel (Sitio web → Pie de página); lo de la derecha es el respaldo. */
const texts = computed(() => footer.value?.contactPage)
const title = computed(() => [texts.value?.title ?? '¿Tienes dudas?', texts.value?.titleAccent ?? 'Escríbenos'])
const description = computed(() => texts.value?.description
  ?? 'Dinos qué haces y qué quieres lograr. Te ayudamos a elegir tu programa y resolvemos tus dudas de matrícula.')

const solo = computed(() => loaded.value && !email.value && !phone.value && !address.value && !whatsappHref())
const whatsapp = computed(() => {
  const href = whatsappHref()
  return href ? { label: 'Prefiero WhatsApp', href } : null
})
const form = ref<InstanceType<typeof ContactForm> | null>(null)
</script>

<template>
  <PageShell id="ct">
    <PageHead
      class="ct-head" :class="{ 'is-long': title.join('').length > 40 }"
      :title="loading ? '' : title" :mark="loading ? undefined : '.'"
      :eyebrow="loading ? undefined : (texts?.eyebrow ?? 'Contacto · Trujillo · Perú')"
      :lead="loading ? undefined : description"
    >
      <template v-if="loading" #title>
        <i class="ct-sk h" /><i class="ct-sk h" />
        <span class="vh">Contacto</span>
      </template>
      <template #art><ContactArt /></template>
    </PageHead>

    <div class="wrap ct-main" :class="{ solo }" :aria-busy="loading">
      <ContactChannels v-if="!solo" :loading="loading" :failed="failed" @retry="general.fetch()" />
      <ContactForm ref="form" :form-note="texts?.formNote ?? 'Te responderemos en menos de 24 horas hábiles.'" />
    </div>

    <section v-if="loading" class="ct-faq" aria-hidden="true">
      <div class="wrap"><i class="ct-sk fq-sk" /><div><i v-for="n in 4" :key="n" class="ct-sk ch" /></div></div>
    </section>
    <FaqList v-else-if="faqs.length" :faqs="faqs" :whatsapp-href="whatsappHref()" @ask="form?.focusMessage()" />

    <ClosingSection
      title="Mira los programas que vienen."
      text="Revisa cuáles tienen matrícula abierta y cuándo empiezan."
      :primary="{ label: 'Ver programas', to: '/programs' }"
      :secondary="whatsapp"
      compact
    />
  </PageShell>
</template>
