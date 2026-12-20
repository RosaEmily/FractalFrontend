<script setup lang="ts">
import { computed } from "vue";
import LandingBadge from "../ui/LandingBadge.vue";
import ProgramEnrollCard from "./ProgramEnrollCard.vue";
import { statusVariant } from "../../composables/programDetail";
import type { Offer } from "../../models/offer.model";

const props = defineProps<{ offer: Offer }>();

// Path stats
const uniqueTeachers = computed(() => [
  ...new Set(props.offer.courses.map((c) => c.teacher)),
]);

const features = computed(() => [
  `${props.offer.courses.length} cursos incluidos`,
  "Acceso a aula virtual 24/7",
  "Certificado oficial Autodesk ATC",
  "Bolsa de trabajo Fractal",
]);
</script>

<template>
<section
  class="bg-surface-page px-6 md:px-16 pt-9 pb-20 relative overflow-hidden"
>
  <div
    class="absolute -right-30 top-15 w-125 h-125 rounded-full bg-accent-soft opacity-40 pointer-events-none"
  />
  <div
    class="relative grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12 items-start"
  >
    <div>
      <div class="flex flex-wrap items-center gap-2.5 mb-6">
        <LandingBadge variant="accent" size="md">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <polygon points="5 3 19 12 5 21" />
          </svg>
          Ruta de carrera
        </LandingBadge>
        <LandingBadge variant="paper" size="md"
          >{{ offer.courses.length }} cursos</LandingBadge
        >
        <LandingBadge :variant="statusVariant(offer.status)" size="md">{{
          offer.status_label
        }}</LandingBadge>
      </div>

      <p
        class="font-mono text-caption tracking-widest uppercase text-secondary-500 mb-3"
      >
        {{ offer.prefix }}
      </p>
      <h1
        class="font-display font-bold leading-[0.95] tracking-tight text-[clamp(3.25rem,6.5vw,5.5rem)] text-secondary-900 text-balance"
      >
        {{ offer.name }}<span class="text-primary-500">.</span>
      </h1>
      <p
        class="font-body text-[1.125rem] leading-relaxed text-secondary-500 mt-5 max-w-[37.5rem] text-pretty"
      >
        {{ offer.courses.length }} cursos secuenciales que te llevan de
        cero a especialista. Con metodología BIM, casos reales de obra y
        proyectos entregables al final de cada módulo.
      </p>

      <!-- Stats -->
      <div
        class="mt-9 bg-line border border-line rounded-xl overflow-hidden grid grid-cols-2 gap-px sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4"
      >
        <div
          v-for="s in [
            {
              label: 'CURSOS',
              value: offer.courses.length,
              accent: true,
            },
            {
              label: 'DURACIÓN',
              value: offer.duration_label ?? '—',
              accent: false,
            },
            {
              label: 'DOCENTES',
              value: uniqueTeachers.length,
              accent: false,
            },
          ]"
          :key="s.label"
          class="bg-surface-paper px-5 py-5"
        >
          <p
            class="font-mono text-[0.5625rem] tracking-widest uppercase text-secondary-400"
          >
            {{ s.label }}
          </p>
          <p
            :class="[
              'font-display text-[1.75rem] font-bold mt-1 tracking-tight leading-none',
              s.accent ? 'text-primary-500' : 'text-secondary-900',
            ]"
          >
            {{ s.value }}
          </p>
        </div>
      </div>
    </div>

      <!-- Enroll card (same as single) -->
      <ProgramEnrollCard :offer="offer" :features="features" />
  </div>
</section>
</template>
