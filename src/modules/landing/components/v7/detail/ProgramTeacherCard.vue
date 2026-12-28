<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import HomePicture from "../../home/HomePicture.vue";
import type { OfferCourse } from "../../../models/offer.model";
import { teacherName } from "./detail-format";

const props = defineProps<{ course: OfferCourse; index: number }>();

const teacher = computed(() => props.course.teacher_detail);
const name = computed(() => teacherName(props.course));
const initials = computed(() =>
  `${teacher.value?.first_name?.[0] ?? ""}${teacher.value?.last_name?.[0] ?? ""}`.toUpperCase(),
);
const specialties = computed(() => (teacher.value?.specialty ?? "").split(",").map((s) => s.trim()).filter(Boolean));

const ICONS = {
  linkedin: "M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 10v7M8 7v.01M12 17v-7M12 13c0-4 5-4 5 0v4",
  web: "M12 2a10 10 0 1 0 .01 0zM2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z",
  cv: "M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8",
};
const links = computed(() =>
  [
    { href: teacher.value?.social_networks?.linkedin, label: "LinkedIn", icon: ICONS.linkedin },
    { href: teacher.value?.social_networks?.other, label: "Sitio web", icon: ICONS.web },
    { href: teacher.value?.cv, label: "Ver CV", icon: ICONS.cv },
  ].filter((l) => !!l.href),
);
</script>

<template>
  <article v-if="!teacher" class="dt-who">
    <div class="dt-face"><b aria-hidden="true">?</b></div>
    <div class="dt-who-body">
      <h3>{{ name || "Docente por confirmar" }}</h3>
      <p v-if="!name">Publicaremos quién dicta este curso apenas esté definido.</p>
    </div>
  </article>
  <article v-else class="dt-who" :class="`dt-c${index % 3}`" data-live>
    <div class="dt-face">
      <b aria-hidden="true">{{ initials }}</b>
      <HomePicture :src="teacher.photo_url" :alt="name" />
    </div>
    <div class="dt-who-body">
      <p v-if="teacher.experience_years" class="dt-years">
        <svg viewBox="0 0 320 180" aria-hidden="true">
          <path pathLength="1" style="--i: 0" d="M78 130c0-55 36-92 82-92s82 37 82 92" />
          <path pathLength="1" style="--i: 1" d="M58 130h204v20H58z" />
          <path pathLength="1" style="--i: 2" d="M138 42V24h44v18M138 42v62M182 42v62" />
        </svg>
        <b>{{ teacher.experience_years }}+</b> años de experiencia
      </p>
      <h3>{{ name }}</h3>
      <p v-if="teacher.academic_degree_name" class="dt-degree">{{ teacher.academic_degree_name }}</p>
      <p v-if="teacher.description" class="dt-desc">{{ teacher.description }}</p>
      <ul v-if="specialties.length" class="dt-tags"><li v-for="s in specialties" :key="s">{{ s }}</li></ul>
      <div class="dt-actions">
        <RouterLink class="btn white" :to="`/instructors/${teacher.public_id}`">Ver perfil</RouterLink>
        <a
          v-for="l in links" :key="l.label" class="btn dt-pill" :href="l.href!" target="_blank" rel="noopener noreferrer"
          :aria-label="`${l.label} de ${name}`"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="l.icon" /></svg>{{ l.label }}
        </a>
      </div>
    </div>
  </article>
</template>
