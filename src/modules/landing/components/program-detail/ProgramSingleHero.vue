<script setup lang="ts">
import { computed } from "vue";
import LandingBadge from "../ui/LandingBadge.vue";
import ProgramEnrollCard from "./ProgramEnrollCard.vue";
import { statusVariant } from "../../composables/programDetail";
import type { Offer } from "../../models/offer.model";

const props = defineProps<{ offer: Offer }>();

// Meta strip for single-course hero
const metaItems = computed(() => {
  /*
   * Solo datos que existen: la duración se deriva de las fechas de los cursos y
   * la modalidad es un hecho del negocio (todo es en vivo).
   *
   * v4 quitó "INICIA · 10 JUL": era una fecha fija del mockup, y derivarla del
   * primer curso daba un dato que no siempre existe.
   */
  return [
    { label: "CURSOS", value: String(props.offer.courses.length) },
    {
      label: "DURACIÓN",
      value: props.offer.duration_label ?? "—",
    },
    { label: "MODALIDAD", value: "En vivo" },
  ];
});

const features = [
  "Material descargable PDF + DWG",
  "Acceso a aula virtual 24/7",
  "Certificado oficial Autodesk ATC",
  "Bolsa de trabajo Fractal",
];
</script>

<template>
<section
  class="bg-surface-page px-6 md:px-16 pt-9 pb-20 relative overflow-hidden"
>
  <div
    class="grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12 items-start"
  >
    <!-- Left -->
    <div>
      <div class="flex flex-wrap items-center gap-2.5 mb-6">
        <LandingBadge variant="soft" size="md">{{
          offer.prefix
        }}</LandingBadge>
        <LandingBadge :variant="statusVariant(offer.status)" size="md">{{
          offer.status_label
        }}</LandingBadge>
      </div>

      <h1
        class="font-display font-bold leading-[0.95] tracking-tight text-[clamp(3rem,6vw,5rem)] text-secondary-900 text-balance"
      >
        {{ offer.name }}<span class="text-primary-500">.</span>
      </h1>

      <p
        class="font-body text-[1.125rem] leading-relaxed text-secondary-500 mt-5 mb-6 max-w-[36rem] text-pretty"
      >
        {{
          offer.courses[0]?.description ||
          `Certifícate oficialmente en ${offer.name} con el sello Autodesk. Aprende con docentes que ejercen y produce entregables a nivel profesional.`
        }}
      </p>

      <!-- Tags -->
      <div class="flex flex-wrap gap-1.5">
        <span
          v-for="tag in offer.courses[0]?.tags ?? []"
          :key="tag"
          class="font-mono text-caption text-secondary-500 px-2.5 py-1 bg-surface-paper border border-line rounded-full tracking-wide"
          >{{ tag }}</span
        >
      </div>

      <!-- Meta strip -->
      <div
        class="mt-9 bg-line border border-line rounded-xl overflow-hidden grid grid-cols-2 gap-px sm:grid-cols-3"
      >
        <div
          v-for="(m, i) in metaItems"
          :key="m.label"
          :class="[
            'px-4 py-4 flex items-center gap-3 bg-surface-paper odd:last:col-span-2 sm:odd:last:col-span-1',
          ]"
        >
          <div
            class="w-9 h-9 rounded-lg bg-accent-soft text-primary-500 flex items-center justify-center shrink-0"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <template v-if="i === 0">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </template>
              <template v-else-if="i === 1">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3.5 2" />
              </template>
              <template v-else-if="i === 2">
                <polygon points="5 3 19 12 5 21" />
              </template>
              <template v-else>
                <circle cx="12" cy="8" r="5" />
                <path d="M5 20a7 7 0 0114 0" />
              </template>
            </svg>
          </div>
          <div>
            <p
              class="font-mono text-[0.5625rem] tracking-widest uppercase text-secondary-400"
            >
              {{ m.label }}
            </p>
            <p
              class="font-display text-[1rem] font-bold text-secondary-900 mt-0.5 tracking-tight"
            >
              {{ m.value }}
            </p>
          </div>
        </div>
      </div>
    </div>

      <!-- Enroll card -->
      <ProgramEnrollCard :offer="offer" :features="features" />
  </div>
</section>
</template>
