<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { mdiArrowRight, mdiFileAccountOutline, mdiLinkedin, mdiWeb } from '@mdi/js'
import { HeroCore } from '@/shared/components'
import { initialsFromParts } from '@/shared/utils/initials'
import ProgramTags from '../programs/ProgramTags.vue'
import type { Teacher } from '@/modules/landing/models/teacher.model'

const props = defineProps<{ teacher: Teacher; palette: { readonly bg: string; readonly fg: string } }>()

const name = computed(() => `${props.teacher.first_name} ${props.teacher.last_name}`)

const specialties = computed<string[]>(() => {
  const value: unknown = props.teacher.specialty
  if (Array.isArray(value)) return value as string[]
  return String(value ?? '').split(',').map((s) => s.trim()).filter(Boolean)
})

const links = computed(() => [
  { href: props.teacher.social_networks?.linkedin, icon: mdiLinkedin, label: 'LinkedIn' },
  { href: props.teacher.social_networks?.other, icon: mdiWeb, label: 'Sitio web' },
  { href: props.teacher.cv, icon: mdiFileAccountOutline, label: 'CV' },
].filter((link) => link.href))
</script>

<template>
  <article
    class="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-paper transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
  >
    <div class="relative aspect-4/3 overflow-hidden" :style="{ background: palette.bg }">
      <span
        class="absolute inset-0 m-auto flex size-28 select-none items-center justify-center rounded-full bg-surface-paper font-display text-[2.5rem] font-extrabold tracking-tight shadow-sm"
        :style="{ color: palette.fg }"
        aria-hidden="true"
      >{{ initialsFromParts(teacher.first_name, teacher.last_name) }}</span>
      <img
        v-if="teacher.photo_url"
        :src="teacher.photo_url"
        :alt="name"
        loading="lazy"
        decoding="async"
        class="absolute inset-0 size-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')"
      />
      <span
        v-if="teacher.experience_years != null"
        class="absolute top-3 right-3 rounded-full border border-line bg-surface-paper px-2.5 py-1 font-mono text-micro font-semibold text-secondary-900"
      >{{ teacher.experience_years }}+ años</span>
    </div>

    <div class="flex flex-1 flex-col gap-2 p-5">
      <p v-if="teacher.academic_degree_name" class="truncate font-mono text-micro uppercase tracking-widest text-primary-600">
        {{ teacher.academic_degree_name }}
      </p>
      <h3 class="line-clamp-2 wrap-anywhere font-display text-[1.125rem] font-bold leading-snug tracking-tight text-secondary-900" :title="name">
        {{ name }}
      </h3>
      <p v-if="teacher.description" class="line-clamp-2 wrap-anywhere font-body text-small text-secondary-500">
        {{ teacher.description }}
      </p>
      <ProgramTags :tags="specialties" :limit="3" class="mt-1" />

      <div class="mt-auto flex items-center gap-1.5 border-t border-line-soft pt-3.5">
        <!-- Por encima del enlace estirado de la tarjeta -->
        <a
          v-for="link in links"
          :key="link.label"
          :href="link.href ?? undefined"
          :aria-label="`${link.label} de ${name}`"
          :title="link.label"
          target="_blank"
          rel="noopener noreferrer"
          class="relative z-10 flex size-8 items-center justify-center rounded-full border border-line bg-surface-page text-secondary-500 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
        >
          <HeroCore :path="link.icon" class="size-4" />
        </a>
        <!-- El enlace cubre toda la tarjeta -->
        <RouterLink
          :to="{ name: 'instructor-detail', params: { publicId: teacher.public_id } }"
          :aria-label="`Ver perfil de ${name}`"
          class="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full border border-accent-tint bg-accent-soft px-3.5 font-body text-caption font-semibold text-primary-600 transition-colors after:absolute after:inset-0 group-hover:border-primary-500 group-hover:bg-primary-500 group-hover:text-white"
        >
          Ver perfil
          <HeroCore :path="mdiArrowRight" class="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </RouterLink>
      </div>
    </div>
  </article>
</template>
