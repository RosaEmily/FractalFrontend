<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { initialsFromParts } from '@/shared/utils/initials'
import HomePicture from '../../home/HomePicture.vue'
import InstructorFigures from './InstructorFigures.vue'
import type { TeacherDetail } from '../../../models/teacher.model'

const props = defineProps<{ teacher: TeacherDetail }>()

const name = computed(() => [props.teacher.first_name, props.teacher.last_name].filter(Boolean).join(' '))
const words = computed(() => name.value.split(/\s+/).filter(Boolean))
/** `specialty` es texto libre separado por comas. */
const specialties = computed(() => (props.teacher.specialty ?? '').split(',').map((s) => s.trim()).filter(Boolean))

const links = computed(() => {
  const social = props.teacher.social_networks
  return [
    { label: 'LinkedIn', href: social?.linkedin, d: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 10v7M8 7v.01M12 17v-7M12 13c0-4 5-4 5 0v4' },
    { label: 'Sitio web', href: social?.other, d: 'M12 2a10 10 0 1 0 .01 0zM2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z' },
    { label: 'Ver CV', href: props.teacher.cv, d: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8' },
  ].filter((l) => l.href)
})
</script>

<template>
  <section class="pg-head dt-head dc-head">
    <div class="wrap">
      <nav class="dt-crumbs" aria-label="Ruta">
        <RouterLink :to="{ name: 'instructors' }">Instructores</RouterLink>
        <span aria-hidden="true">/</span>
        <span>{{ name }}</span>
      </nav>
      <div class="dc-photo" data-live>
        <b aria-hidden="true">{{ initialsFromParts(teacher.first_name, teacher.last_name) }}</b>
        <HomePicture :src="teacher.photo_url" :alt="name" />
      </div>
      <div class="dc-intro">
        <p v-if="teacher.academic_degree_name" class="dt-badges"><span>{{ teacher.academic_degree_name }}</span></p>
        <h1 :class="{ long: name.length > 36 }">
          <template v-for="(word, i) in words" :key="i">
            <span :style="{ '--i': Math.min(i, 8) }">{{ word }}<i v-if="i === words.length - 1">.</i></span>
            {{ ' ' }}
          </template>
        </h1>
        <ul v-if="specialties.length" class="dt-tags">
          <li v-for="s in specialties" :key="s">{{ s }}</li>
        </ul>
        <p v-if="teacher.description" class="dt-lead">{{ teacher.description }}</p>
        <div v-if="links.length" class="dc-links">
          <a v-for="l in links" :key="l.label" class="btn dc-link" :href="l.href!" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="l.d" /></svg>{{ l.label }}
          </a>
        </div>
      </div>
      <InstructorFigures :teacher="teacher" />
    </div>
  </section>
</template>
