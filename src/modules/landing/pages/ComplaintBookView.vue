<script setup lang="ts">
/**
 * Libro de Reclamaciones virtual: hoja de reclamación pública.
 *
 * Los datos del proveedor (razón social, RUC, domicilio) salen de Sitio web →
 * Pie de página. La hoja se guarda en la API, que devuelve el código y la fecha
 * límite de respuesta, y envía la constancia por correo.
 */
import LandingLayout from '../layouts/LandingLayout.vue'
import { provideComplaintForm, useComplaintForm } from '../composables/complaintForm'
import ComplaintIntro from '../components/complaint-book/ComplaintIntro.vue'
import ComplaintReceipt from '../components/complaint-book/ComplaintReceipt.vue'
import ComplaintForm from '../components/complaint-book/ComplaintForm.vue'

const ctx = useComplaintForm()
provideComplaintForm(ctx)
const { submitted } = ctx
</script>

<template>
  <LandingLayout>
    <section class="bg-surface-page px-6 md:px-16 py-16 md:py-24 relative overflow-hidden">
      <div class="absolute -right-50 -top-1/5 w-150 h-150 rounded-full bg-accent-soft opacity-40 pointer-events-none" />

      <div class="relative grid grid-cols-1 lg:grid-cols-[5fr_7fr] gap-12 lg:gap-16 items-start">
        <ComplaintIntro />

        <!-- Derecha: hoja -->
        <div class="contact-form relative overflow-hidden bg-surface-paper border border-line rounded-lg shadow-md p-5 sm:p-8 self-start">
          <!-- Filete de acento: igual que la tarjeta de contacto -->
          <div class="absolute inset-x-0 top-0 h-1 bg-primary-500" aria-hidden="true" />
          <ComplaintReceipt v-if="submitted" />
          <ComplaintForm v-else />
        </div>
      </div>
    </section>
  </LandingLayout>
</template>
