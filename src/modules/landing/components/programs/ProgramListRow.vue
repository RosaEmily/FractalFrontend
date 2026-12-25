<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import LandingBadge from '../ui/LandingBadge.vue'
import ProgramInCartTag from './ProgramInCartTag.vue'
import ProgramTags from './ProgramTags.vue'
import LandingImage from '../ui/LandingImage.vue'
import { mdiArrowRight } from '@mdi/js'
import { HeroCore } from '@/shared/components'
import type { Offer } from '@/modules/landing/models/offer.model'
import { offerTypeLabel } from '@/modules/landing/constants/labels'

const props = defineProps<{ program: Offer }>()

const placeholder = new URL('@/assets/course/placeholder.jpg', import.meta.url).href

const tags = computed(() => props.program.courses[0]?.tags ?? [])

const STATUS_VARIANT: Record<string, 'open' | 'upcoming' | 'soft' | 'ink'> = {
  open:    'open',
  upcoming:'upcoming',
  ongoing: 'soft',
  ended:   'ink',
}
</script>

<template>
  <RouterLink
    :to="`/programs/${program.id}`"
    class="group grid grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[10rem_minmax(0,1fr)_auto] gap-4 sm:gap-6 items-center bg-surface-paper border border-line rounded-2xl p-3.5 sm:p-4.5 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300"
  >
    <!-- Image -->
    <div class="relative overflow-hidden rounded-lg aspect-video bg-line-soft">
      <LandingImage
        :src="program.image_url"
        :alt="program.name"
        :fallback-src="placeholder"
        img-class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
    </div>

    <!-- Content -->
    <div class="min-w-0">
      <div class="flex items-center gap-2 flex-wrap mb-1.5">
        <LandingBadge variant="tint" size="sm">{{ offerTypeLabel(program.type) }}</LandingBadge>
        <LandingBadge :variant="STATUS_VARIANT[program.status] ?? 'soft'" size="sm" class="max-w-full whitespace-normal!">
          {{ program.status_label }}
        </LandingBadge>
        <ProgramInCartTag :offer-id="program.id" />
      </div>

      <h3 class="font-display font-bold text-[1.0625rem] leading-snug tracking-tight text-secondary-900 wrap-anywhere">
        {{ program.prefix }} {{ program.name }}
      </h3>

      <p class="font-body text-small text-secondary-400 mt-1">
        {{ program.duration_label ?? '—' }} · {{ program.courses.length }} curso{{ program.courses.length !== 1 ? 's' : '' }}
      </p>

      <ProgramTags v-if="tags.length" :tags="tags" :limit="4" class="mt-2.5" />
    </div>

    <!-- Price + CTA: columna de ancho fijo para que las divisorias queden alineadas -->
    <div class="col-span-2 flex items-center justify-between gap-3 border-t border-line-soft pt-3.5 sm:col-span-1 sm:min-w-36 sm:flex-col sm:items-end sm:justify-center sm:self-stretch sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
      <div class="font-display font-extrabold text-[1.375rem] tracking-tight whitespace-nowrap tabular-nums text-secondary-900">{{ program.price }}</div>
      <!-- Toda la fila es el enlace: esto solo lo indica, y se llena al pasar el cursor -->
      <span class="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-accent-tint bg-accent-soft px-3.5 font-body text-caption font-semibold whitespace-nowrap text-primary-600 transition-all duration-300 group-hover:border-primary-500 group-hover:bg-primary-500 group-hover:text-white group-focus-visible:border-primary-500 group-focus-visible:bg-primary-500 group-focus-visible:text-white sm:mt-2">
        Ver detalle
        <HeroCore :path="mdiArrowRight" class="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none" />
      </span>
    </div>
  </RouterLink>
</template>
