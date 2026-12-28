<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import type { Offer } from "../../../models/offer.model";
import DetailMedia from "./DetailMedia.vue";
import { teacherName } from "./detail-format";

const props = defineProps<{ offer: Offer }>();

const path = computed(() => props.offer.courses.length > 1);
const course = computed(() => props.offer.courses[0]);
const words = computed(() => props.offer.name.split(" "));

const description = computed(() => {
  const o = props.offer;
  return path.value
    ? o.learning_path?.description ||
        `${o.courses.length} cursos en secuencia que te llevan de cero a especialista, con metodología BIM, casos reales de obra y un proyecto entregable al final de cada módulo.`
    : course.value?.description ||
        `Certifícate oficialmente en ${o.name} con el sello Autodesk. Aprende con docentes que ejercen y produce entregables a nivel profesional.`;
});

const image = computed(
  () => props.offer.image_url || (path.value ? props.offer.learning_path?.image_url : course.value?.image_url),
);

/* Dibujos de los datos del programa: mismo trazo que las cifras de la ficha del docente. */
const DRAW: Record<string, string[]> = {
  Cursos: ["M50 40h100c6 0 10 4 10 10v110c0-6-4-10-10-10H50z", "M270 40H170c-6 0-10 4-10 10v110c0-6 4-10 10-10h100z", "M72 70h60M72 95h60M188 70h60M188 95h60"],
  Duración: ["M90 36h140a12 12 0 0 1 12 12v100a12 12 0 0 1-12 12H90a12 12 0 0 1-12-12V48a12 12 0 0 1 12-12z", "M78 74h164M120 20v32M200 20v32", "M122 116l25 24 50-48"],
  Modalidad: ["M70 28h180a10 10 0 0 1 10 10v94a10 10 0 0 1-10 10H70a10 10 0 0 1-10-10V38a10 10 0 0 1 10-10z", "M142 60l46 26-46 26z", "M36 162h248"],
  Docentes: ["M128 40a28 28 0 1 1 0 56 28 28 0 0 1 0-56zM74 160c0-34 24-54 54-54s54 20 54 54", "M204 52a22 22 0 1 1 0 44", "M208 110c24 4 40 22 40 50"],
};

const facts = computed(() => {
  const teachers = new Set(
    props.offer.courses.map((c) => c.teacher_detail?.public_id || teacherName(c)).filter(Boolean),
  ).size;
  return (
    [
      ["Cursos", props.offer.courses.length],
      ["Duración", props.offer.duration_label],
      ["Modalidad", "En vivo"],
      ["Docentes", path.value ? teachers : 0],
    ] as const
  ).filter(([, value]) => value);
});
</script>

<template>
  <section class="pg-head dt-head">
    <div class="wrap">
      <div class="dt-intro">
        <nav class="dt-crumbs" aria-label="Ruta">
          <RouterLink to="/programs">Programas</RouterLink><span aria-hidden="true">/</span>
          <span>{{ path ? "Líneas de carrera" : "Certificaciones" }}</span>
        </nav>
        <p class="dt-badges">
          <span v-if="offer.prefix">{{ offer.prefix }}</span>
          <span class="dt-state" :class="offer.is_sold_out ? 'full' : offer.status">
            {{ offer.is_sold_out ? "Cupo lleno" : offer.status_label }}
          </span>
        </p>
        <h1 :class="{ long: offer.name.length > 60 }">
          <template v-for="(w, i) in words" :key="i">
            <span :style="{ '--i': Math.min(i, 8) }">{{ w }}<i v-if="i === words.length - 1">.</i></span>{{ " " }}
          </template>
        </h1>
        <p class="dt-lead">{{ description }}</p>
        <ul v-if="!path && course?.tags?.length" class="dt-tags"><li v-for="t in course.tags" :key="t">{{ t }}</li></ul>
        <dl class="dt-facts" :style="{ '--cols': facts.length }">
          <div v-for="([label, value], n) in facts" :key="label" :style="{ '--n': n }" data-live>
            <dt>{{ value === 1 && (label === "Cursos" || label === "Docentes") ? label.slice(0, -1) : label }}</dt>
            <dd>{{ value }}</dd>
            <svg viewBox="0 0 320 180" aria-hidden="true">
              <path v-for="(d, i) in DRAW[label]" :key="i" pathLength="1" :style="{ '--i': i }" :d="d" />
            </svg>
          </div>
        </dl>
      </div>
      <div class="dt-shot" data-live>
        <DetailMedia :src="image" :alt="offer.name" :art="path ? 2 : 1" big />
      </div>
    </div>
  </section>
</template>
