<script setup lang="ts">
/** Ficha de la galería de docentes: cerrada muestra foto y nombre; abierta, sus datos. */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { initialsFromParts } from '@/shared/utils/initials'
import LineasArt from './LineasArt.vue'
import MentorPhoto from './MentorPhoto.vue'
import type { Teacher } from '../../models/teacher.model'

const props = defineProps<{ teacher: Teacher; index: number; total: number; on: boolean; off: boolean }>()
defineEmits<{ open: []; peek: []; hover: [event: PointerEvent] }>()

const name = computed(() => [props.teacher.first_name, props.teacher.last_name].filter(Boolean).join(' '))
</script>

<template>
  <article :class="{ on, 'mentors-off': off }" :data-k="index % 4" :inert="off || undefined">
    <div class="media">
      <span class="blank">
        <LineasArt :i="index" />
        <b>{{ initialsFromParts(teacher.first_name, teacher.last_name) }}</b>
      </span>
      <MentorPhoto :src="teacher.photo_url" :alt="name" />
    </div>
    <button
      type="button" class="open" :aria-expanded="on" :aria-label="[name, teacher.specialty].filter(Boolean).join(', ')"
      @click="$emit('open')" @focus="$emit('peek')" @pointermove="$emit('hover', $event)"
    />
    <p class="vname">{{ name }}<small>{{ teacher.specialty }}</small></p>
    <div class="info" :inert="!on || undefined">
      <div class="mentors-top">
        <p v-if="teacher.specialty" class="spec">{{ teacher.specialty }}</p>
        <span v-if="total > 1" class="mentors-count" aria-hidden="true"><b>{{ index + 1 }}</b> / {{ total }}</span>
      </div>
      <div class="mentors-who">
        <h3 :class="{ 'mentors-long': name.length > 24 }">{{ name }}</h3>
        <p v-if="teacher.description">{{ teacher.description }}</p>
      </div>
      <div>
        <dl v-if="teacher.experience_years || teacher.academic_degree_name">
          <div v-if="teacher.experience_years" class="mentors-years">
            <dt>{{ teacher.experience_years === 1 ? 'año' : 'años' }} de experiencia</dt>
            <dd>{{ teacher.experience_years }}</dd>
          </div>
          <div v-if="teacher.academic_degree_name"><dt>Formación</dt><dd>{{ teacher.academic_degree_name }}</dd></div>
        </dl>
        <div class="actions">
          <RouterLink class="btn white" :to="{ name: 'instructor-detail', params: { publicId: teacher.public_id } }">Ver perfil</RouterLink>
          <a v-if="teacher.social_networks?.linkedin" class="round" :href="teacher.social_networks.linkedin" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 10v7M8 7v.01M12 17v-7M12 13c0-4 5-4 5 0v4" /></svg>
          </a>
          <a v-if="teacher.social_networks?.other" class="round" :href="teacher.social_networks.other" target="_blank" rel="noopener noreferrer" aria-label="Sitio web">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 .01 0zM2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z" /></svg>
          </a>
          <a v-if="teacher.cv" class="round" :href="teacher.cv" target="_blank" rel="noopener noreferrer">CV</a>
        </div>
      </div>
    </div>
    <slot />
    <i class="line"><i class="time" /></i>
  </article>
</template>
