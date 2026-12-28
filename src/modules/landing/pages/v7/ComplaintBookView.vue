<script setup lang="ts">
/**
 * Libro de Reclamaciones virtual (diseño v7). El envío y la validación son los
 * de `useComplaintForm`; el proveedor sale de Sitio web → Pie de página.
 */
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import PageShell from '../../components/v7/page/PageShell.vue'
import PageHead from '../../components/v7/page/PageHead.vue'
import ClosingSection from '../../components/home/ClosingSection.vue'
import ComplaintArt from '../../components/v7/complaint/ComplaintArt.vue'
import ComplaintAside from '../../components/v7/complaint/ComplaintAside.vue'
import ComplaintPanel from '../../components/v7/complaint/ComplaintPanel.vue'
import { provideComplaintForm, useComplaintForm } from '../../composables/complaintForm'
import { useSiteContact } from '../../composables/useSiteContact'
import '../../components/v7/complaint/reclamaciones.css'

const ctx = useComplaintForm()
provideComplaintForm(ctx)
useServiceReload(() => (ctx.optionsFailed.value ? ctx.loadOptions() : undefined))
const { whatsappHref } = useSiteContact()
</script>

<template>
  <PageShell id="lr">
    <PageHead
      class="lr-head" :title="['Cuéntanos', 'qué pasó']" mark="."
      eyebrow="Libro de reclamaciones · Perú"
      lead="Registra aquí tu reclamo o queja. Recibirás un código y te responderemos por escrito."
    >
      <template #art><ComplaintArt /></template>
    </PageHead>

    <div class="wrap lr-main">
      <ComplaintAside />
      <ComplaintPanel />
    </div>

    <ClosingSection
      title="¿Te quedó alguna duda?"
      text="Escríbenos y te ayudamos a resolverla."
      :primary="{ label: 'Ir a contacto', to: '/contact' }"
      :secondary="whatsappHref() ? { label: 'Prefiero WhatsApp', href: whatsappHref()! } : null"
      compact
    />
  </PageShell>
</template>
