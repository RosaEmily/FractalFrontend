<script setup lang="ts">
import { SkeletonCore } from "@/shared/components";
import LandingLayout from '../layouts/LandingLayout.vue'
import InstructorsHeader from '../components/instructors/InstructorsHeader.vue'
import InstructorsFilters from '../components/instructors/InstructorsFilters.vue'
import InstructorCard from '../components/instructors/InstructorCard.vue'
import InstructorsPagination from '../components/instructors/InstructorsPagination.vue'
import ServiceState from '@/shared/components/ui/service-state/index.vue'
import { useInstructorsView } from '../composables/instructorsView'

const {
  loading, failed, loadTeachers, search, activeFilter, currentPage, palette, stats, SPECIALTY_FILTERS,
  totalRecords, totalPages, paginated, pageNumbers, setFilter, goPage,
} = useInstructorsView()
</script>

<template>
  <LandingLayout>
    <InstructorsHeader :stats="stats" />

    <!-- Filters + Grid -->
    <section class="bg-surface-page px-6 md:px-16 py-12">
      <InstructorsFilters
        v-model:search="search"
        :filters="SPECIALTY_FILTERS"
        :active-filter="activeFilter"
        @set-filter="setFilter"
        @search-input="currentPage = 1"
      />

      <!-- Skeleton -->
      <div v-if="loading" class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-5">
        <div v-for="i in 8" :key="i" class="rounded-lg overflow-hidden bg-surface-paper border border-line">
          <SkeletonCore class="aspect-4/3 h-auto! bg-line-soft!" border-radius="0" />
          <div class="p-5 flex flex-col gap-3">
            <SkeletonCore class="bg-line!" border-radius="0.25rem" width="75%" height="1rem" />
            <SkeletonCore class="bg-line-soft!" border-radius="0.25rem" width="50%" height="0.75rem" />
          </div>
        </div>
      </div>

      <!-- Grid -->
      <div v-else-if="paginated.length > 0" class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-5">
        <InstructorCard
          v-for="(teacher, i) in paginated"
          :key="teacher.public_id"
          :teacher="teacher"
          :palette="palette(i)"
        />
      </div>

      <!-- Empty -->
      <ServiceState v-else-if="failed" size="page" title="No pudimos cargar los instructores" @retry="loadTeachers" />
      <div v-else class="flex flex-col items-center justify-center py-24 text-secondary-400">
        <p class="font-display font-bold text-[1.25rem] text-secondary-700">Sin resultados</p>
        <p class="font-body text-[0.875rem] mt-2">Prueba con otro nombre o especialidad</p>
      </div>

      <InstructorsPagination
        v-if="!loading && totalPages > 1"
        :shown="paginated.length"
        :total-records="totalRecords"
        :current-page="currentPage"
        :total-pages="totalPages"
        :page-numbers="pageNumbers"
        @go-page="goPage"
      />
    </section>
  </LandingLayout>
</template>
