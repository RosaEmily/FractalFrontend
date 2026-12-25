<template>
  <div class="flex min-h-0 flex-1 flex-col">

    <!-- Loading skeleton -->
    <div v-if="loading" class="space-y-4 px-6 py-4">
      <div v-for="n in 4" :key="n" class="space-y-2">
        <SkeletonCore class="bg-line-soft!" border-radius="0.25rem" width="6rem" height="0.75rem" />
        <SkeletonCore class="bg-line-soft!" border-radius="0.25rem" height="1rem" />
        <SkeletonCore class="bg-line-soft!" border-radius="0.25rem" width="75%" height="1rem" />
      </div>
    </div>

    <template v-else>
      <!-- Solo las opciones hacen scroll; los botones quedan siempre a la vista -->
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
      <!-- Tipo -->
      <ProgramFilterGroup label="Tipo" :selected="filters.types.length">
        <ProgramFilterOptions
          :options="typeOptions"
          :selected="filters.types"
          @toggle="toggleOption(filters.types, $event)"
        />
      </ProgramFilterGroup>

      <!-- Tags -->
      <ProgramFilterGroup label="Tags" :selected="filters.tags.length">
        <ProgramFilterOptions
          :options="tagOptions"
          :selected="filters.tags"
          search-label="Buscar tag"
          @toggle="toggleOption(filters.tags, $event)"
        />
      </ProgramFilterGroup>

      <!-- Moneda -->
      <ProgramFilterGroup label="Moneda" :selected="filters.currencies.length">
        <ProgramFilterOptions
          :options="currencyOptions"
          :selected="filters.currencies"
          search-label="Buscar moneda"
          @toggle="toggleOption(filters.currencies, $event)"
        />
      </ProgramFilterGroup>

      <!-- Precio -->
      <ProgramFilterGroup v-if="priceHasRange" :label="priceCurrency ? `Precio (${priceCurrency.code})` : 'Precio'">
        <RangeSlider v-model="filters.priceRange" @update:model-value="applySoon" :min="priceRange.min" :max="priceRange.max" />
        <div class="grid grid-cols-2 gap-2 mt-3">
          <span class="rounded-md border border-line bg-surface-page px-3 py-1.5">
            <span class="block font-mono text-micro uppercase tracking-widest text-secondary-400">Desde</span>
            <span class="font-mono text-small text-secondary-900">{{ formatPrice(filters.priceRange[0]) }}</span>
          </span>
          <span class="rounded-md border border-line bg-surface-page px-3 py-1.5">
            <span class="block font-mono text-micro uppercase tracking-widest text-secondary-400">Hasta</span>
            <span class="font-mono text-small text-secondary-900">{{ formatPrice(filters.priceRange[1]) }}</span>
          </span>
        </div>
      </ProgramFilterGroup>

      <!-- Duración -->
      <ProgramFilterGroup v-if="durationHasRange" label="Duración (meses)">
        <RangeSlider v-model="filters.durationRange" @update:model-value="applySoon" :min="filterOptions.durationRange.min" :max="filterOptions.durationRange.max" />
        <div class="grid grid-cols-2 gap-2 mt-3">
          <span class="rounded-md border border-line bg-surface-page px-3 py-1.5">
            <span class="block font-mono text-micro uppercase tracking-widest text-secondary-400">Desde</span>
            <span class="font-mono text-small text-secondary-900">{{ filters.durationRange[0] }} mes{{ filters.durationRange[0] !== 1 ? 'es' : '' }}</span>
          </span>
          <span class="rounded-md border border-line bg-surface-page px-3 py-1.5">
            <span class="block font-mono text-micro uppercase tracking-widest text-secondary-400">Hasta</span>
            <span class="font-mono text-small text-secondary-900">{{ filters.durationRange[1] }} {{ filters.durationRange[1] === 1 ? 'mes' : 'meses' }}</span>
          </span>
        </div>
      </ProgramFilterGroup>

      <!-- Docente -->
      <ProgramFilterGroup label="Docente" :selected="filters.teachers.length">
        <ProgramFilterOptions
          :options="teacherOptions"
          :selected="filters.teachers"
          search-label="Buscar docente"
          @toggle="toggleOption(filters.teachers, $event)"
        />
      </ProgramFilterGroup>

      </div>

      <!-- En el drawer la lista tapa los resultados: el botón dice cuántos hay y lo cierra -->
      <div v-if="drawer" class="flex gap-2.5 border-t border-line px-6 py-4">
        <ButtonCore class="v3-btn-soft w-auto! shrink-0" label="Limpiar" @click="resetFilters" />
        <ButtonCore
          class="flex-1"
          :loading="resultsLoading"
          :label="resultsCount === 1 ? 'Ver 1 resultado' : `Ver ${resultsCount} resultados`"
          @click="emit('close')"
        />
      </div>
    </template>

  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { ButtonCore, SkeletonCore } from '@/shared/components'
  import RangeSlider from '../RangeSlider.vue'
  import ProgramFilterOptions from './ProgramFilterOptions.vue'
  import ProgramFilterGroup from './ProgramFilterGroup.vue'
  import { priceRangeFor, resolvePriceCurrency } from '@/modules/landing/utils/price-currency'
  import { offerFiltersService } from '@/modules/landing/services/offer-filters.service'
  import type { OfferFilters, OfferFilterState } from '@/modules/landing/models/offer.model'

  const filters = defineModel<OfferFilterState>({ required: true })

  /**
   * `ranges-loaded`: emite el rango real apenas se conoce (carga inicial),
   * para que `ProgramsView` pueda sembrar `filters.priceRange`/`durationRange`
   * con los límites reales en vez de los `[0,3000]`/`[1,12]` fijos con los que
   * arranca el `ref` antes de que este componente resuelva el servicio.
   *
   * `apply`: cada cambio del panel se aplica al momento (los deslizadores,
   * cuando dejan de moverse). `close` solo lo usa el drawer móvil.
   *
   * `options-loaded`: las opciones completas (con label legible), para que
   * `ProgramsView` pueda armar los chips de filtros activos sin volver a
   * pedir el mismo endpoint.
   */
  const emit = defineEmits<{
    'ranges-loaded': [durationRange: [number, number]]
    'options-loaded': [options: OfferFilters]
    apply: []
    close: []
  }>()

  defineProps<{ drawer?: boolean; resultsCount?: number; resultsLoading?: boolean }>()

  let applyTimer: ReturnType<typeof setTimeout> | undefined

  /** El deslizador emite en cada paso: se busca una vez, al detenerse. */
  function applySoon() {
    clearTimeout(applyTimer)
    applyTimer = setTimeout(() => emit('apply'), 400)
  }
  onBeforeUnmount(() => clearTimeout(applyTimer))

  const loading = ref(true)

  const EMPTY_FILTERS: OfferFilters = {
    types: [],
    tags: [],
    teachers: [],
    currencies: [],
    defaultCurrencyId: null,
    durationRange: { min: 1, max: 1 },
  }

  const filterOptions = ref<OfferFilters>(EMPTY_FILTERS)

  const typeOptions = computed(() => filterOptions.value.types.map((o) => ({ id: o.value, label: o.label, count: o.count })))
  const tagOptions = computed(() => filterOptions.value.tags.map((o) => ({ id: o.id, label: o.name, count: o.count })))
  const currencyOptions = computed(() => filterOptions.value.currencies.map((o) => ({ id: o.id, label: `${o.name} (${o.code})`, count: o.count })))
  const teacherOptions = computed(() => filterOptions.value.teachers.map((o) => ({ id: o.publicId, label: o.name, count: o.count })))

  /**
   * Con una sola oferta activa (o varias con el mismo precio/duración),
   * `min === max` y el slider de PrimeVue divide por cero al calcular el
   * porcentaje del segundo thumb — se ve como un único círculo pegado al
   * extremo izquierdo. En ese caso no hay rango que filtrar: se muestra el
   * valor fijo en vez del slider.
   */
  /*
   * El slider trabaja dentro de UNA moneda (la elegida o la de por defecto del
   * backend): precios de monedas distintas no se comparan. Se muestra con el
   * símbolo de la BD.
   */
  const priceCurrency = computed(() => resolvePriceCurrency(
    filterOptions.value.currencies, filters.value.currencies, filterOptions.value.defaultCurrencyId,
  ))
  const priceRange = computed(() => priceRangeFor(
    filterOptions.value.currencies, filters.value.currencies, filterOptions.value.defaultCurrencyId,
  ))
  const priceHasRange = computed(() => priceRange.value.max > priceRange.value.min)

  function formatPrice(value: number): string {
    return `${priceCurrency.value?.symbol ?? ''} ${value.toLocaleString()}`.trim()
  }

  // Al cambiar la moneda del slider, el rango elegido de la anterior ya no vale.
  // (La primera resolución, al cargar las opciones, no cuenta: ya la siembra la vista.)
  watch(() => priceCurrency.value?.id, (_id, previous) => {
    if (previous === undefined) return
    filters.value.priceRange = [priceRange.value.min, priceRange.value.max]
  })
  const durationHasRange = computed(() => filterOptions.value.durationRange.max > filterOptions.value.durationRange.min)

  onMounted(async () => {
    const result = await offerFiltersService.get()
    if (result) {
      filterOptions.value = result
      // Primero las opciones: el precio inicial sale del rango de la moneda por defecto.
      emit('options-loaded', result)
      emit('ranges-loaded', [result.durationRange.min, result.durationRange.max])
    }
    loading.value = false
  })

  /**
   * Alterna un valor dentro del array del filtro.
   *
   * `ProgramFilterOptions` solo avisa qué opción se tocó, así que la
   * pertenencia se maneja acá. Se muta el array en sitio para no reemplazar
   * el objeto del `defineModel`.
   */
  async function toggleOption<T>(list: T[], value: T) {
    const index = list.indexOf(value)

    if (index === -1) list.push(value)
    else list.splice(index, 1)

    // Al cambiar la moneda, el rango de precio se reajusta antes de buscar.
    await nextTick()
    clearTimeout(applyTimer)
    emit('apply')
  }

  function resetFilters() {
    const defaultPrice = priceRangeFor(filterOptions.value.currencies, [], filterOptions.value.defaultCurrencyId)
    filters.value = {
      types: [],
      tags: [],
      teachers: [],
      currencies: [],
      priceRange: [defaultPrice.min, defaultPrice.max],
      durationRange: [filterOptions.value.durationRange.min, filterOptions.value.durationRange.max],
    }
    clearTimeout(applyTimer)
    emit('apply')
  }
</script>
