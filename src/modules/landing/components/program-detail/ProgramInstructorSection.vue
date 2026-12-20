<script setup lang="ts">
import { computed } from "vue";
import { teacherInitials } from "../../composables/programDetail";
import type { Offer } from "../../models/offer.model";

const props = defineProps<{ offer: Offer }>();

/** Docente del primer curso, con los datos que guarda `teachers`. */
const firstCourse = computed(() => props.offer.courses[0] ?? null);
const teacher = computed(() => firstCourse.value?.teacher_detail ?? null);
</script>

<template>
<section
  class="bg-surface-paper border-t border-line px-6 md:px-16 py-20"
>
  <div class="mb-12">
    <p
      class="font-mono text-caption tracking-widest uppercase text-primary-500 mb-3"
    >
      01 · Tu instructor
    </p>
    <h2
      class="font-display font-bold text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] tracking-tight text-secondary-900"
    >
      Aprende con quien<br />lo hace en
      <span class="text-primary-500">obra real</span>.
    </h2>
  </div>

  <div
    class="bg-surface-page border border-line rounded-2xl p-6 sm:p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-[20rem_1fr] gap-8 lg:gap-14 items-center relative overflow-hidden"
  >
    <div
      class="absolute -right-15 -bottom-15 w-60 h-60 rounded-full bg-accent-soft opacity-50 pointer-events-none"
    />

    <!-- Photo placeholder -->
    <div
      class="relative aspect-[4/5] max-w-72 w-full mx-auto lg:max-w-none bg-accent-tint rounded-xl flex items-center justify-center overflow-hidden"
    >
      <div
        class="absolute inset-0"
        style="
          background-image: radial-gradient(
            #e94e1b26 1px,
            transparent 1px
          );
          background-size: 0.875rem 0.875rem;
          mask: radial-gradient(circle, black 30%, transparent 70%);
          -webkit-mask: radial-gradient(
            circle,
            black 30%,
            transparent 70%
          );
        "
      />
      <span
        class="relative font-display text-[6rem] lg:text-[8.75rem] font-extrabold text-primary-500 leading-none tracking-tight"
      >
        {{ firstCourse ? teacherInitials(firstCourse) : "" }}
      </span>
    </div>

    <!-- Info -->
    <div class="relative">
      <!--
        Datos REALES del docente (`teachers`), no el bloque de muestra:
        antes decía "14+ años" y "Senior Trainer · Fractal Studio" para
        cualquiera. Cada línea se omite si el docente no la tiene cargada.
      -->
      <p
        v-if="teacher?.experience_years"
        class="font-mono text-caption tracking-widest uppercase text-primary-500"
      >
        {{ teacher.experience_years }}+ AÑOS DE EXPERIENCIA
      </p>
      <h3
        class="font-display text-[2rem] lg:text-[2.75rem] font-bold text-secondary-900 break-words mt-3.5 mb-1.5 leading-none tracking-tight"
      >
        {{ offer.courses[0]?.teacher }}
      </h3>
      <p
        v-if="teacher?.academic_degree_name"
        class="font-body text-[1.0625rem] text-secondary-500 mb-6"
      >
        {{ teacher.academic_degree_name }}
      </p>
      <p
        v-if="teacher?.description"
        class="font-body text-[1rem] leading-relaxed text-secondary-500 mb-6 max-w-[33.75rem] text-pretty"
      >
        {{ teacher.description }}
      </p>
      <!-- `specialty` es texto libre en la BD, no una lista de tags. -->
      <div v-if="teacher?.specialty" class="flex flex-wrap gap-1.5 mb-6">
        <span
          class="font-mono text-micro text-secondary-500 px-2.5 py-1 border border-line rounded-full bg-surface-paper tracking-wide"
          >{{ teacher.specialty }}</span
        >
      </div>
    </div>
  </div>
</section>
</template>
