<script setup lang="ts">
import { SkeletonCore } from "@/shared/components";
import { RouterLink } from 'vue-router'
import LandingSectionHeader from './ui/LandingSectionHeader.vue'
import LandingButton from './ui/LandingButton.vue'
import TeacherCard from './TeacherCard.vue'
import type { Teacher } from '@/modules/landing/models/teacher.model'

defineProps<{ teachers: Teacher[]; skeleton: boolean }>()
</script>

<template>
  <section class="bg-surface-page py-24">
    <div class="px-6 md:px-16">
      <LandingSectionHeader
        :index="5"
        eyebrow="CLAUSTRO · DOCENTES EN ACTIVO"
        subtitle="Profesionales que diseñan, modelan y coordinan obras BIM en Perú y el extranjero. No solo enseñan: ejercen."
      >
        <template #title>
          Aprende con <span class="text-primary-500 italic">expertos</span><br>que coordinan obras reales.
        </template>
        <template #action>
          <RouterLink to="/instructors">
            <LandingButton variant="secondary" size="md">Ver claustro completo</LandingButton>
          </RouterLink>
        </template>
      </LandingSectionHeader>

      <div class="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <!-- Skeleton -->
        <template v-if="skeleton">
          <div v-for="i in 4" :key="i" class="bg-surface-paper border border-line rounded-lg overflow-hidden shadow-sm">
            <SkeletonCore class="aspect-4/5 h-auto! bg-line-soft!" border-radius="0" />
            <div class="p-5 flex flex-col gap-3">
              <SkeletonCore class="bg-line!" border-radius="0.25rem" width="75%" height="1rem" />
              <SkeletonCore class="bg-line-soft!" border-radius="0.25rem" width="50%" height="0.75rem" />
              <div class="flex gap-2 mt-2">
                <SkeletonCore class="bg-line-soft!" border-radius="0.25rem" width="3rem" height="1.25rem" />
                <SkeletonCore class="bg-line-soft!" border-radius="0.25rem" width="4rem" height="1.25rem" />
              </div>
            </div>
          </div>
        </template>

        <!-- Real teachers -->
        <template v-else>
          <TeacherCard
            v-for="(teacher, i) in teachers.slice(0, 4)"
            :key="teacher.document_number"
            :teacher="teacher"
            :index="i"
          />
        </template>
      </div>
    </div>
  </section>
</template>
