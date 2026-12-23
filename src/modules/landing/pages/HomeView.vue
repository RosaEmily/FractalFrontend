<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import LandingLayout from '../layouts/LandingLayout.vue'
import BannerSection from '../components/BannerSection.vue'
import KpisSection from '../components/KpisSection.vue'
import CoursesSection from '../components/CoursesSection.vue'
import RoutesSection from '../components/RoutesSection.vue'
import TeachersSection from '../components/TeachersSection.vue'
import PartnersSection from '../components/PartnersSection.vue'
import ReviewsSection from '../components/ReviewsSection.vue'
import FinalCtaSection from '../components/FinalCtaSection.vue'
import { useGeneralStore } from '@/modules/landing/stores/useGeneralStore'
import { useOfferStore } from '@/modules/landing/stores/useOfferStore'
import ServiceState from '@/shared/components/ui/service-state/index.vue'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import { safeRequest } from '@/shared/utils/request'
import { teacherService } from '@/modules/landing/services/teacher.service'
import { testimonialService } from '@/modules/landing/services/testimonial.service'
import { offerService } from '@/modules/landing/services/offer.service'
import type { Teacher } from '@/modules/landing/models/teacher.model'
import type { Testimonial } from '@/modules/landing/models/testimonial.model'
import type { Offer } from '@/modules/landing/models/offer.model'

const generalStore = useGeneralStore()
const offerStore = useOfferStore()

const teachers = ref<Teacher[]>([])
const teachersLoading = ref(false)
const teachersFailed = ref(false)

/**
 * Testimonios curados (`is_featured=1`) desde `landing/testimonials`.
 * Reemplaza el array hardcodeado de 3 reviews fijas (Ana María López / Carlos
 * Martínez / Luca Fernández, commit 46e5139). Puede venir vacío o con menos de
 * 3: `ReviewsSection.vue` ya reparte en grid, no asume una cantidad fija.
 */
const reviews = ref<Testimonial[]>([])

/**
 * Programas de tipo línea de carrera a la venta (v4: la sección "Líneas de
 * carrera" pinta ofertas, no los `learning_paths` sueltos). Puede venir vacío:
 * la sección se oculta sola.
 */
const pathOffers = ref<Offer[]>([])
const pathOffersLoading = ref(false)
const pathOffersFailed = ref(false)

const banner  = computed(() => generalStore.data?.banner  ?? [])
const kpis    = computed(() => generalStore.data?.kpis    ?? [])
const partners = computed(() => generalStore.data?.partners ?? [])
const offers  = computed(() => offerStore.data?.offers    ?? [])

async function fetchTeachers() {
  teachersLoading.value = true
  const { data, status } = await safeRequest(() => teacherService.get(), { showAlert: false })
  if (status) teachers.value = data?.teachers ?? []
  teachersFailed.value = !status
  teachersLoading.value = false
}

async function fetchReviews() {
  const { data, status } = await safeRequest(() => testimonialService.get(), { showAlert: false })
  if (status) reviews.value = data ?? []
  // Sin alerta si falla: la sección se oculta sola con 0 reviews (ver template).
}

async function fetchPathOffers() {
  pathOffersLoading.value = true
  const { data, status } = await safeRequest(
    () => offerService.list({ types: ['learning_path'], limit: '8', order: 'enrollment_end_date:desc' }),
    { showAlert: false },
  )
  if (status) pathOffers.value = data?.offers ?? []
  pathOffersFailed.value = !status
  pathOffersLoading.value = false
}

/** El último filtro pedido, para reintentar el mismo. */
let offerType: string | null = null

/** Los 4 de "Últimos lanzamientos": el filtro por tipo y el tope los aplica el backend. */
function fetchOffers(type: string | null = null) {
  offerType = type
  return offerStore.fetch({
    page: '1',
    limit: '4',
    order: 'enrollment_end_date:desc',
    ...(type ? { types: [type] } : {}),
  })
}

/** Vuelve a pedir SOLO lo que falló; lo que ya cargó no se toca. */
function reloadFailed() {
  return Promise.all([
    generalStore.error ? generalStore.ensure() : null,
    offerStore.error ? fetchOffers(offerType) : null,
    teachersFailed.value ? fetchTeachers() : null,
    pathOffersFailed.value ? fetchPathOffers() : null,
    reviews.value.length ? null : fetchReviews(),
  ])
}

useServiceReload(reloadFailed)

/** No llegó nada de lo principal: una sola pantalla en vez de un error por sección. */
const allFailed = computed(() =>
  !generalStore.data && !!generalStore.error
  && !offers.value.length && !!offerStore.error
  && teachersFailed.value,
)

onMounted(async () => {
  await Promise.all([
    generalStore.ensure(),
    fetchTeachers(),
    fetchReviews(),
    fetchPathOffers(),
    // Arranca en "Todos"; cada tab vuelve a pedir al backend (`@select-type`).
    fetchOffers(),
  ])
})
</script>

<template>
  <LandingLayout>
    <ServiceState
      v-if="allFailed"
      size="page"
      title="Estamos con problemas para cargar la página"
      @retry="reloadFailed"
    >
      <RouterLink to="/contact" class="inline-flex min-h-11 items-center rounded-full border border-secondary-900 px-6 font-body text-small font-semibold text-secondary-900 transition-colors hover:bg-secondary-900 hover:text-white">
        Ir a contacto
      </RouterLink>
    </ServiceState>
    <template v-else>
      <ServiceState
        v-if="generalStore.error && !generalStore.loading && !generalStore.data"
        title="No pudimos cargar la portada"
        @retry="generalStore.ensure()"
      />
      <BannerSection :banner="banner" :skeleton="generalStore.loading" />
      <KpisSection
        v-if="generalStore.loading || generalStore.data || !generalStore.error"
        :kpis="kpis"
        :skeleton="generalStore.loading"
      />
      <ServiceState
        v-if="offerStore.error && !offerStore.loading && !offers.length"
        title="No pudimos cargar los programas"
        @retry="fetchOffers(offerType)"
      />
      <CoursesSection :offers="offers" :skeleton="offerStore.loading" @select-type="fetchOffers" />
      <ServiceState
        v-if="pathOffersFailed && !pathOffersLoading"
        title="No pudimos cargar las líneas de carrera"
        @retry="fetchPathOffers"
      />
      <RoutesSection v-else :offers="pathOffers" :skeleton="pathOffersLoading" />
      <ServiceState
        v-if="teachersFailed && !teachersLoading"
        title="No pudimos cargar los instructores"
        @retry="fetchTeachers"
      />
      <TeachersSection v-else :teachers="teachers" :skeleton="teachersLoading" />
      <PartnersSection :partners="partners" :skeleton="generalStore.loading" />
      <ReviewsSection v-if="reviews.length" :reviews="reviews" />
      <FinalCtaSection />
    </template>
  </LandingLayout>
</template>
