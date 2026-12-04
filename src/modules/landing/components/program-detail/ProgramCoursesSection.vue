<script setup lang="ts">
import { ref } from "vue";
import { shortTime } from "@/shared/utils/format";
import type { Offer } from "../../models/offer.model";

defineProps<{ offer: Offer }>();

// Roadmap / Path course expanded row
const openCourse = ref<number>(0);
</script>

<template>
<section
  class="bg-surface-cream px-6 md:px-16 py-[5.625rem]"
>
  <div class="mb-12">
    <p
      class="font-mono text-[0.6875rem] tracking-widest uppercase text-primary-500 mb-3"
    >
      02 · Cursos incluidos · Detalle
    </p>
    <h2
      class="font-display font-bold text-[clamp(32px,4.5vw,52px)] leading-[1.05] tracking-tight text-secondary-900"
    >
      Lo que aprenderás en cada módulo.
    </h2>
    <p class="font-body text-[1rem] text-secondary-500 mt-3 max-w-xl">
      Cada curso es independiente: docente, horarios, fechas y proyecto
      entregable.
    </p>
  </div>

  <div class="flex flex-col gap-3.5 max-w-[68.75rem] mx-auto">
    <div
      v-for="(c, i) in offer.courses"
      :key="i"
      :class="[
        'bg-surface-paper border rounded-lg overflow-hidden transition-all duration-200',
        openCourse === i ? 'border-primary-500 shadow-sm' : 'border-line',
      ]"
    >
      <button
        class="w-full grid items-center gap-6 px-7 py-6 cursor-pointer"
        style="grid-template-columns: 3.75rem 1fr auto"
        @click="openCourse = openCourse === i ? -1 : i"
      >
        <div
          class="w-15 h-15 rounded-md bg-primary-500 text-white flex flex-col items-center justify-center shrink-0"
        >
          <span
            class="font-mono text-[0.5625rem] opacity-70 uppercase tracking-wide"
            >MÓD</span
          >
          <span
            class="font-display text-[1.375rem] font-extrabold leading-none mt-0.5 tracking-tight"
            >{{ String(i + 1).padStart(2, "0") }}</span
          >
        </div>

        <div class="text-left">
          <div class="flex flex-wrap items-center gap-2.5 mb-1.5">
            <h4
              class="font-display text-[1.375rem] font-bold text-secondary-900 tracking-tight"
            >
              {{ c.name }}
            </h4>
            <span
              v-for="tag in (c.tags ?? []).slice(0, 2)"
              :key="tag"
              class="font-mono text-[0.625rem] text-secondary-500 px-2 py-0.5 border border-line rounded-sm tracking-wide"
              >{{ tag }}</span
            >
          </div>
          <div
            class="flex flex-wrap gap-4 font-body text-[0.8125rem] text-secondary-500"
          >
            <span class="flex items-center gap-1.5">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#E94E1B"
                stroke-width="1.6"
                stroke-linecap="round"
              >
                <circle cx="12" cy="8" r="5" />
                <path d="M5 20a7 7 0 0114 0" />
              </svg>
              {{ c.teacher }}
            </span>
            <span
              v-if="c.schedules?.[0]"
              class="flex items-center gap-1.5"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#E94E1B"
                stroke-width="1.6"
                stroke-linecap="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l2 1" />
              </svg>
              {{ c.schedules[0].day }} · {{ shortTime(c.schedules[0].start_time) }} –
              {{ shortTime(c.schedules[0].end_time) }}
            </span>
            <span v-if="c.start_date" class="flex items-center gap-1.5">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#E94E1B"
                stroke-width="1.6"
                stroke-linecap="round"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              {{
                new Date(c.start_date)
                  .toLocaleDateString("es-PE", {
                    day: "2-digit",
                    month: "short",
                  })
                  .toUpperCase()
              }}
            </span>
          </div>
        </div>

        <div class="flex items-center gap-3.5 shrink-0">
          <span
            :class="[
              'w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200',
              openCourse === i
                ? 'bg-primary-500 text-white rotate-45'
                : 'bg-surface-page text-secondary-500',
            ]"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 3v10M3 8h10"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
            </svg>
          </span>
        </div>
      </button>

      <Transition name="fade-down">
        <div
          v-if="openCourse === i"
          class="px-7 pb-7 border-t border-line"
        >
          <!-- v4: solo lo que tiene tabla detrás — los horarios del curso
               (si hay más de uno) y sus etiquetas. -->
          <div class="pt-5 grid grid-cols-1 md:grid-cols-[3.75rem_1fr] gap-6">
            <div class="hidden md:block" />
            <div>
              <div v-if="c.schedules?.length > 1" class="mb-4">
                <p class="font-mono text-[0.625rem] tracking-widest uppercase text-secondary-500 mb-2.5">
                  Horario completo
                </p>
                <div class="flex flex-col gap-1.5">
                  <span
                    v-for="(sch, j) in c.schedules"
                    :key="j"
                    class="font-body text-[0.844rem] text-secondary-500"
                  >
                    {{ sch.day }} · {{ shortTime(sch.start_time) }}–{{ shortTime(sch.end_time) }}
                  </span>
                </div>
              </div>
              <div v-if="c.tags?.length">
                <p class="font-mono text-[0.625rem] tracking-widest uppercase text-secondary-500 mb-2.5">
                  Etiquetas
                </p>
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="tag in c.tags"
                    :key="tag"
                    class="font-mono text-[0.656rem] text-secondary-500 px-[0.563rem] py-1 border border-line rounded-full"
                  >
                    {{ tag }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</section>
</template>

<style scoped src="./ProgramCoursesSection.css"></style>
