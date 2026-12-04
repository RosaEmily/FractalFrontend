<script setup lang="ts">
import { computed, onMounted, watch } from "vue";
import { useRoute, RouterLink } from "vue-router";
import LandingLayout from "../layouts/LandingLayout.vue";
import LandingButton from "../components/ui/LandingButton.vue";
import ProgramSingleHero from "../components/program-detail/ProgramSingleHero.vue";
import ProgramPathHero from "../components/program-detail/ProgramPathHero.vue";
import ProgramInstructorSection from "../components/program-detail/ProgramInstructorSection.vue";
import ProgramRoadmapSection from "../components/program-detail/ProgramRoadmapSection.vue";
import ProgramScheduleSection from "../components/program-detail/ProgramScheduleSection.vue";
import ProgramCoursesSection from "../components/program-detail/ProgramCoursesSection.vue";
import ProgramTeamSection from "../components/program-detail/ProgramTeamSection.vue";
import { useOfferDetailStore } from "../stores/useOfferDetailStore";
import { useToastStore } from "@/shared/stores/useToastStore";

const route = useRoute();
const store = useOfferDetailStore();
const toastStore = useToastStore();

const offer = computed(() => store.data);
const isPath = computed(() => (offer.value?.courses.length ?? 0) > 1);

function loadOffer() {
  const id = Number(route.params.id);
  if (!isNaN(id)) store.fetch(id);
}

watch(
  () => store.error,
  (err) => {
    if (err) toastStore.showToastError({ detail: err });
  },
);
onMounted(loadOffer);
</script>

<template>
  <LandingLayout>
    <!-- SKELETON -->
    <template v-if="store.loading">
      <div class="bg-surface-page px-6 md:px-16 py-10 animate-pulse">
        <div class="h-4 w-48 bg-line rounded mb-8" />
        <div class="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-12">
          <div class="flex flex-col gap-5">
            <div class="h-6 w-32 bg-line rounded-full" />
            <div class="h-20 w-3/4 bg-line rounded" />
            <div class="h-4 w-full bg-line rounded" />
            <div class="h-4 w-5/6 bg-line rounded" />
            <div class="h-24 bg-line rounded-xl mt-4" />
          </div>
          <div class="h-96 bg-line rounded-xl" />
        </div>
      </div>
    </template>

    <!-- ERROR -->
    <template v-else-if="store.error && !offer">
      <div
        class="bg-surface-page px-6 md:px-16 py-32 flex flex-col items-center justify-center gap-4 text-center"
      >
        <p class="font-display font-bold text-[1.5rem] text-secondary-900">
          No se pudo cargar el programa
        </p>
        <p class="font-body text-[0.9375rem] text-secondary-500">
          {{ store.error }}
        </p>
        <RouterLink to="/programs">
          <LandingButton variant="primary" size="md"
            >Volver al catálogo</LandingButton
          >
        </RouterLink>
      </div>
    </template>

    <template v-else-if="offer">
      <!-- ─── Breadcrumb ─────────────────────────────────────────────────────────── -->
      <div class="bg-surface-page px-6 md:px-16 pt-5">
        <nav
          class="font-mono text-[0.6875rem] tracking-widest uppercase text-secondary-400 flex items-center gap-2"
        >
          <RouterLink
            to="/programs"
            class="hover:text-secondary-900 transition-colors"
            >Programas</RouterLink
          >
          <span>/</span>
          <span
            v-if="isPath"
            class="hover:text-secondary-900 transition-colors cursor-default"
            >Líneas de carrera</span
          >
          <span
            v-else
            class="hover:text-secondary-900 transition-colors cursor-default"
            >Certificaciones</span
          >
          <span>/</span>
          <span class="text-secondary-900">{{ offer.prefix }}</span>
        </nav>
      </div>

      <ProgramSingleHero v-if="!isPath" :offer="offer" />
      <ProgramPathHero v-else :offer="offer" />

      <ProgramInstructorSection v-if="!isPath" :offer="offer" />

      <ProgramRoadmapSection v-if="isPath" :offer="offer" />

      <ProgramScheduleSection
        v-if="!isPath && offer.courses[0]?.schedules?.length"
        :offer="offer"
      />

      <ProgramCoursesSection v-if="isPath" :offer="offer" />

      <ProgramTeamSection v-if="isPath" :offer="offer" />
    </template>
  </LandingLayout>
</template>
