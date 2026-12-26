<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'
import LandingLayout from '../layouts/LandingLayout.vue'
// La base va antes que las secciones: a igual especificidad debe ganar el CSS de cada una.
import '../components/home/base.css'
import HeroSection from '../components/home/HeroSection.vue'
import KpisSection from '../components/home/KpisSection.vue'
import ProgramsSection from '../components/home/ProgramsSection.vue'
import PathsSection from '../components/home/PathsSection.vue'
import MentorsSection from '../components/home/MentorsSection.vue'
import AlliesSection from '../components/home/AlliesSection.vue'
import OpinionsSection from '../components/home/OpinionsSection.vue'
import ClosingSection from '../components/home/ClosingSection.vue'
import { useReveal } from '../composables/useReveal'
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
const teachersLoading = ref(true)
const teachersFailed = ref(false)

/**
 * Testimonios curados (`is_featured=1`) desde `landing/testimonials`.
 * Reemplaza el array hardcodeado de 3 reviews fijas (Ana María López / Carlos
 * Martínez / Luca Fernández, commit 46e5139). Puede venir vacío o con menos de
 * 3: `ReviewsSection.vue` ya reparte en grid, no asume una cantidad fija.
 */
const reviews = ref<Testimonial[]>([])
const reviewsLoading = ref(true)

/**
 * Programas de tipo línea de carrera a la venta (v4: la sección "Líneas de
 * carrera" pinta ofertas, no los `learning_paths` sueltos). Puede venir vacío:
 * la sección se oculta sola.
 */
const pathOffers = ref<Offer[]>([])
const pathOffersLoading = ref(true)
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
  // Sin alerta si falla: la sección se oculta sola con 0 reviews.
  reviewsLoading.value = false
}

async function fetchPathOffers() {
  pathOffersLoading.value = true
  const { data, status } = await safeRequest(
    () => offerService.list({ types: ['learning_path'], limit: '48', order: 'enrollment_end_date:desc' }),
    { showAlert: false },
  )
  if (status) pathOffers.value = data?.offers ?? []
  pathOffersFailed.value = !status
  pathOffersLoading.value = false
}

/** Todas las ofertas (hasta el tope del API): la portada filtra por tipo sin volver a pedir. */
function fetchOffers() {
  return offerStore.fetch({ page: '1', limit: '48', order: 'enrollment_end_date:desc' })
}

/** Vuelve a pedir SOLO lo que falló; lo que ya cargó no se toca. */
function reloadFailed() {
  return Promise.all([
    generalStore.error ? generalStore.ensure() : null,
    offerStore.error ? fetchOffers() : null,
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
    fetchOffers(),
  ])
})

const root = ref<HTMLElement | null>(null)
useReveal(root)

const generalLoading = computed(() => !generalStore.data && !generalStore.error)
const offersLoading = computed(() => !offerStore.data && !offerStore.error)

/** Avance de la página para la barra bajo el header. */
function onScroll(event: Event) {
  const el = event.target as HTMLElement
  const max = el.scrollHeight - el.clientHeight
  root.value?.style.setProperty('--p', String(max ? el.scrollTop / max : 0))
}

const scroller = ref<HTMLElement | null>(null)
onMounted(() => {
  scroller.value = root.value?.closest<HTMLElement>('.overflow-y-auto') ?? null
  scroller.value?.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => scroller.value?.removeEventListener('scroll', onScroll))
</script>

<template>
  <LandingLayout>
    <div ref="root" class="hv7">
      <div class="progress" aria-hidden="true"><i /></div>
      <ServiceState
        v-if="allFailed"
        size="page"
        title="Estamos con problemas para cargar la página"
        @retry="reloadFailed"
      >
        <RouterLink to="/contact" class="btn ghost">Ir a contacto</RouterLink>
      </ServiceState>
      <template v-else>
        <ServiceState
          v-if="generalStore.error && !generalStore.loading && !generalStore.data"
          title="No pudimos cargar la portada"
          @retry="generalStore.ensure()"
        />
        <HeroSection :banner="banner" :offers="offers" :loading="generalLoading" :offers-loading="offersLoading" />
        <KpisSection :kpis="kpis" :loading="generalLoading" />
        <ServiceState
          v-if="offerStore.error && !offerStore.loading && !offers.length"
          title="No pudimos cargar los programas"
          @retry="fetchOffers"
        />
        <ProgramsSection v-else :offers="offers" :loading="offersLoading" />
        <ServiceState
          v-if="pathOffersFailed && !pathOffersLoading"
          title="No pudimos cargar las líneas de carrera"
          @retry="fetchPathOffers"
        />
        <PathsSection v-else :offers="pathOffers" :loading="pathOffersLoading" />
        <ServiceState
          v-if="teachersFailed && !teachersLoading"
          title="No pudimos cargar los instructores"
          @retry="fetchTeachers"
        />
        <MentorsSection v-else :teachers="teachers" :loading="teachersLoading" />
        <AlliesSection :partners="partners" :loading="generalLoading" />
        <OpinionsSection :reviews="reviews" :loading="reviewsLoading" />
        <ClosingSection />
      </template>
    </div>
  </LandingLayout>
</template>
