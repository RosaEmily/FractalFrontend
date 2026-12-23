<script setup lang="ts">
import { computed, ref } from 'vue'
import ServiceState from '@/shared/components/ui/service-state/index.vue'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import { SkeletonCore } from "@/shared/components";
import LandingLayout from '../layouts/LandingLayout.vue'
import ProgramCard from '../components/programs/ProgramCard.vue'
import ProgramListRow from '../components/programs/ProgramListRow.vue'
import ProgramFilters from '../components/programs/ProgramFilters.vue'
import ProgramFilterDrawer from '../components/programs/ProgramFilterDrawer.vue'
import ProgramsPageHeader from '../components/programs/ProgramsPageHeader.vue'
import ProgramsSidebarHeader from '../components/programs/ProgramsSidebarHeader.vue'
import ProgramActiveFilterChips from '../components/programs/ProgramActiveFilterChips.vue'
import ProgramsResultsHeader from '../components/programs/ProgramsResultsHeader.vue'
import ProgramsPagination from '../components/programs/ProgramsPagination.vue'
import { SelectCore } from '@/shared/components'
import { usePrograms, PAGE_SIZE, sortOptions } from '../composables/usePrograms'

const {
  offerStore, currentPage, drawerOpen, viewMode, sortBy,
  filters, onRangesLoaded, onOptionsLoaded,
  activeFilterChips, activeFilterCount, applyFilters, removeFilterValue, clearAllFilters,
  programs, totalCount, totalPages, pageNumbers, onPageChange, loadPrograms,
} = usePrograms()

const unavailable = computed(() => !offerStore.loading && !!offerStore.error && !programs.value.length)

/** Los filtros se piden aparte: al recuperar la API se vuelven a montar. */
const filtersKey = ref(0)
async function retryCatalog() {
  await loadPrograms()
  if (!offerStore.error) filtersKey.value += 1
}

useServiceReload(() => (offerStore.error ? retryCatalog() : undefined))
</script>

<template>
  <LandingLayout>
    <ProgramsPageHeader v-model:sort-by="sortBy" />

    <!-- Main content -->
    <ServiceState
      v-if="unavailable"
      size="page"
      title="No pudimos cargar los programas"
      @retry="retryCatalog"
    />

    <!-- `v-show`: los filtros siguen montados y conservan la selección. -->
    <section v-show="!unavailable" class="bg-surface-page px-6 md:px-16 py-10 pb-24">
      <!-- Mobile controls -->
      <div class="flex items-center justify-between mb-8 lg:hidden">
        <button
          @click="drawerOpen = true"
          class="inline-flex min-h-11 items-center gap-2 px-4 border border-line rounded-full font-body text-[0.875rem] font-medium text-secondary-700 bg-surface-paper hover:bg-surface-cream transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 6H21M6 12H18M9 18H15"/>
          </svg>
          Filtros
          <span v-if="activeFilterCount > 0"
            class="bg-primary-500 text-white text-micro rounded-full w-5 h-5 flex items-center justify-center leading-none font-bold">
            {{ activeFilterCount }}
          </span>
        </button>
        <SelectCore
          v-model="sortBy"
          class="landing-select w-40 xs:w-48"
          :options="sortOptions"
          option-label="label"
          option-value="value"
        />
      </div>

      <div class="flex gap-8">
        <!-- Sidebar (desktop) -->
        <aside class="hidden lg:block shrink-0" style="width: 17.5rem">
          <div class="sticky top-10 max-h-[calc(100vh-5rem)] overflow-y-auto bg-surface-paper border border-line rounded-lg p-6">
            <ProgramsSidebarHeader :active-filter-count="activeFilterCount" />

            <ProgramFilters :key="filtersKey" v-model="filters" @ranges-loaded="onRangesLoaded" @options-loaded="onOptionsLoaded" @apply="applyFilters" />
          </div>
        </aside>

        <!-- Grid area -->
        <div class="flex-1 min-w-0">
          <ProgramActiveFilterChips
            v-if="activeFilterChips.length"
            :chips="activeFilterChips"
            @remove="(key, value) => removeFilterValue(key, value as never)"
            @clear="clearAllFilters"
          />

          <ProgramsResultsHeader v-model:view-mode="viewMode" :shown="programs.length" :total-count="totalCount" />

          <!-- Skeleton -->
          <div
            v-if="offerStore.loading"
            :class="viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5' : 'flex flex-col gap-3.5'"
          >
            <SkeletonCore
              v-for="n in PAGE_SIZE" :key="n"
              class="bg-line-soft!"
              border-radius="0.5rem"
              :class="viewMode === 'grid' ? 'aspect-video h-auto!' : ''"
              :height="viewMode === 'grid' ? undefined : '7rem'"
            />
          </div>

          <template v-else>
            <template v-if="programs.length > 0">
              <div v-if="viewMode === 'grid'" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                <ProgramCard v-for="program in programs" :key="program.id" :program="program" />
              </div>
              <div v-else class="flex flex-col gap-3.5">
                <ProgramListRow v-for="program in programs" :key="program.id" :program="program" />
              </div>
            </template>
            <div v-else class="flex flex-col items-center justify-center py-24 text-secondary-400">
              <p class="font-display font-bold text-[1.25rem] text-secondary-700">Sin resultados</p>
              <p class="font-body text-[0.875rem] mt-2">Prueba ajustando los filtros</p>
            </div>
          </template>

          <ProgramsPagination
            v-if="!offerStore.loading && totalPages > 1"
            :current-page="currentPage"
            :total-pages="totalPages"
            :page-numbers="pageNumbers"
            @change="onPageChange"
          />
        </div>
      </div>
    </section>

    <!-- Mobile filter drawer -->
    <ProgramFilterDrawer v-model:open="drawerOpen">
      <ProgramFilters
        v-model="filters"
        @ranges-loaded="onRangesLoaded"
        @options-loaded="onOptionsLoaded"
        @apply="applyFilters(); drawerOpen = false"
      />
    </ProgramFilterDrawer>
  </LandingLayout>
</template>
