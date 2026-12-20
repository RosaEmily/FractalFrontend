<script setup lang="ts">
import { shortTime } from "@/shared/utils/format";
import type { Offer } from "../../models/offer.model";

defineProps<{ offer: Offer }>();
</script>

<template>
<section
  class="bg-surface-paper border-t border-line px-6 md:px-16 py-22.5"
>
  <div class="mb-14">
    <p
      class="font-mono text-caption tracking-widest uppercase text-primary-500 mb-3"
    >
      01 · Roadmap · Progresión completa
    </p>
    <h2
      class="font-display font-bold text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] tracking-tight text-secondary-900"
    >
      De cero a <span class="text-primary-500">especialista</span>, paso a
      paso.
    </h2>
    <p class="font-body text-[1rem] text-secondary-500 mt-3 max-w-xl">
      Cada módulo se construye sobre el anterior. No saltas etapas, no
      aprendes a medias.
    </p>
  </div>

  <!-- Roadmap nodes -->
  <div class="relative md:px-5">
    <div
      class="hidden lg:block absolute top-9 left-15 right-15 h-0.5 bg-line pointer-events-none"
    />
    <div
      class="flex flex-col gap-7 md:grid md:grid-cols-3 md:gap-y-10 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] lg:gap-0"
      :style="{ '--cols': offer.courses.length }"
    >
      <div
        v-for="(c, i) in offer.courses"
        :key="i"
        class="flex flex-row items-start gap-4 text-left md:flex-col md:items-center md:gap-0 md:text-center px-2 relative"
      >
        <div
          class="shrink-0 w-18 h-18 rounded-full bg-surface-paper border-[0.188rem] border-primary-500 text-primary-500 flex items-center justify-center font-display text-[1.5rem] font-extrabold tracking-tight shadow-sm relative z-10"
        >
          {{ String(i + 1).padStart(2, "0") }}
        </div>
        <div class="min-w-0 md:w-full">
        <p
          class="font-mono text-[0.5625rem] tracking-widest uppercase text-primary-500 mt-1 md:mt-3"
        >
          MÓDULO {{ i + 1 }}
        </p>
        <h4
          class="font-display text-[1rem] font-bold text-secondary-900 mt-1.5 leading-tight tracking-tight text-balance"
        >
          {{ c.name }}
        </h4>
        <p
          class="font-mono text-micro text-secondary-400 tracking-wide mt-1"
        >
          {{ c.schedules?.[0] ? `${c.schedules[0].day} · ${shortTime(c.schedules[0].start_time)}` : "" }}
        </p>
        </div>
      </div>
    </div>
  </div>

  <!-- Summary strip -->
  <div
    class="mt-14 bg-surface-page border border-line rounded-xl px-7 py-5 flex flex-wrap justify-between items-center gap-6"
  >
    <div class="flex items-center gap-4">
      <div
        class="w-11 h-11 rounded-lg bg-accent-soft text-primary-500 flex items-center justify-center shrink-0"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <polygon points="5 3 19 12 5 21" />
        </svg>
      </div>
      <div>
        <p
          class="font-mono text-[0.5625rem] tracking-widest uppercase text-secondary-400"
        >
          RUTA · ESTRUCTURA
        </p>
        <p
          class="font-display text-[1.125rem] font-bold text-secondary-900 mt-0.5 tracking-tight"
        >
          {{ offer.courses.length }} módulos secuenciales
        </p>
      </div>
    </div>
    <div class="flex flex-wrap gap-7">
      <div
        v-for="[l, v] in [
          ['CURSOS', String(offer.courses.length)],
          ['MODALIDAD', 'En vivo'],
        ]"
        :key="l"
      >
        <p
          class="font-mono text-[0.5625rem] tracking-widest uppercase text-secondary-400"
        >
          {{ l }}
        </p>
        <p
          class="font-display text-[0.9375rem] font-bold text-secondary-900 mt-1 tracking-tight"
        >
          {{ v }}
        </p>
      </div>
    </div>
  </div>
</section>
</template>
