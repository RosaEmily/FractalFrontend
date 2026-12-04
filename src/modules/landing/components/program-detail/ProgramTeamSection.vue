<script setup lang="ts">
import { computed } from "vue";
import TeacherCard, { type TeacherCardData } from "../TeacherCard.vue";
import type { Offer } from "../../models/offer.model";

const props = defineProps<{ offer: Offer }>();

const uniqueTeachers = computed(() => [
  ...new Set(props.offer.courses.map((c) => c.teacher)),
]);

/** Un docente por persona (dicta varios cursos → una sola tarjeta). */
const teamTeachers = computed<TeacherCardData[]>(() => {
  const seen = new Map<string, TeacherCardData>();
  for (const course of props.offer.courses) {
    const t = course.teacher_detail;
    if (t?.document_number && !seen.has(t.document_number)) seen.set(t.document_number, t);
  }
  return [...seen.values()];
});
</script>

<template>
<section
  class="bg-surface-paper border-t border-line px-6 md:px-16 py-[5.625rem]"
>
  <div class="mb-12">
    <p
      class="font-mono text-[0.6875rem] tracking-widest uppercase text-primary-500 mb-3"
    >
      05 · Tu equipo docente
    </p>
    <h2
      class="font-display font-bold text-[clamp(32px,4.5vw,52px)] leading-[1.05] tracking-tight text-secondary-900"
    >
      <span class="text-primary-500"
        >{{ uniqueTeachers.length }} expertos</span
      >
      a tu disposición.
    </h2>
    <p class="font-body text-[1rem] text-secondary-500 mt-3 max-w-xl">
      Cada curso lo dicta un docente especializado en su área. Todos
      coordinando obras reales en Perú.
    </p>
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
    <TeacherCard
      v-for="(teacher, i) in teamTeachers.slice(0, 3)"
      :key="teacher.document_number"
      :teacher="teacher"
      :index="i"
    />
  </div>
</section>
</template>
