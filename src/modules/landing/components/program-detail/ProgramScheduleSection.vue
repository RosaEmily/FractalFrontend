<script setup lang="ts">
import { computed } from "vue";
import { shortTime } from "@/shared/utils/format";
import { isLimaClock, viewerZoneName } from "@/shared/utils/viewer-time";
import type { Offer } from "../../models/offer.model";

const props = defineProps<{ offer: Offer }>();

/** En qué hora están escritas las de abajo. */
const zoneLabel = computed(() => {
  const at = props.offer.courses[0]?.schedules?.[0]?.starts_at;

  return !at || isLimaClock(at)
    ? "LIMA UTC-5"
    : `TU HORA LOCAL (${viewerZoneName(at)})`;
});
</script>

<template>
<section
  class="bg-surface-page px-6 md:px-16 py-20"
>
  <div class="mb-12">
    <p
      class="font-mono text-caption tracking-widest uppercase text-primary-500 mb-3"
    >
      02 · Horarios · Calendario
    </p>
    <h2
      class="font-display font-bold text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] tracking-tight text-secondary-900"
    >
      Cuándo es y cómo se desarrolla.
    </h2>
  </div>

  <div class="max-w-[40rem]">
    <!-- Schedule list -->
    <div class="bg-surface-paper border border-line rounded-xl p-8">
      <p
        class="font-mono text-[0.5625rem] tracking-widest uppercase text-secondary-400"
      >
        HORARIO SEMANAL · {{ zoneLabel }}
      </p>
      <div class="mt-4 flex flex-col gap-2.5">
        <div
          v-for="(s, i) in offer.courses[0]?.schedules ?? []"
          :key="i"
          class="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-surface-page border border-line rounded-xl"
        >
          <div class="flex items-center gap-3.5">
            <div
              class="w-12 h-12 rounded-lg bg-primary-500 text-white flex flex-col items-center justify-center shrink-0"
            >
              <span
                class="font-mono text-[0.5rem] opacity-80 uppercase tracking-wider"
                >DÍA</span
              >
              <span
                class="font-display text-[1rem] font-bold leading-none mt-0.5"
                >{{ s.day.slice(0, 3) }}</span
              >
            </div>
            <div>
              <p
                class="font-display text-[1.1875rem] font-bold text-secondary-900 tracking-tight"
              >
                {{ shortTime(s.start_time) }} – {{ shortTime(s.end_time) }}
              </p>
              <p
                class="font-body text-[0.75rem] text-secondary-400 mt-0.5"
              >
                3 horas · clases en vivo + grabación
              </p>
            </div>
          </div>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#C5BCAD"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
        </div>
      </div>
    </div>
  </div>
</section>
</template>
