import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLatestRequest } from '@/shared/composables/useLatestRequest'
import { safeRequest } from '@/shared/utils/request'
import { useOfferStore } from '../../stores/useOfferStore'
import { offerFiltersService } from '../../services/offer-filters.service'
import type { OfferFilters } from '../../models/offer.model'
import { buildCatalogQuery, catalogChips, catalogParams, parseCatalogQuery, type CatalogState } from '../../utils/program-catalog'

/** Estado de la página de programas v7. La URL manda: cada cambio se escribe en ella y de ella se consulta. */
export function useProgramCatalogPage() {
  const route = useRoute()
  const router = useRouter()
  const store = useOfferStore()
  const home = route.path

  /* Al salir de la página la ruta cambia antes de desmontar: se conserva lo último propio. */
  let last = parseCatalogQuery(route.query)
  const state = computed(() => {
    if (route.path === home) last = parseCatalogQuery(route.query)
    return last
  })

  function update(next: CatalogState, replace = false) {
    const query = buildCatalogQuery(next)
    if (JSON.stringify(query) === JSON.stringify(buildCatalogQuery(state.value))) return
    void router[replace ? 'replace' : 'push']({ query })
  }

  const options = shallowRef<OfferFilters | null>(null)
  const optionsLoading = ref(true)
  const optionsFailed = ref(false)
  const latest = useLatestRequest()

  async function loadOptions() {
    optionsLoading.value = true
    optionsFailed.value = false
    const isCurrent = latest.begin()
    const { data, status } = await safeRequest(() => offerFiltersService.get(), { showAlert: false })
    if (!isCurrent()) return
    options.value = status ? data : null
    optionsFailed.value = !options.value
    optionsLoading.value = false
  }

  /** Falso hasta la primera respuesta propia: el store puede traer los de la home. */
  const loaded = ref(false)
  const params = computed(() => {
    const s = state.value
    /* El precio se filtra dentro de una moneda: con rango en la URL hay que esperarla. */
    if ((s.priceMin !== undefined || s.priceMax !== undefined) && optionsLoading.value) return null
    return catalogParams(s, options.value)
  })

  async function loadList() {
    if (!params.value) return
    await store.fetch(params.value)
    if (!store.loading) loaded.value = true
  }

  watch(() => JSON.stringify(params.value), loadList, { immediate: true })
  void loadOptions()

  const failed = computed(() => loaded.value && !store.loading && !!store.error)
  const busy = computed(() => !loaded.value || store.loading)
  const offers = computed(() => (loaded.value ? (store.data?.offers ?? []) : []))
  const total = computed(() => (loaded.value ? (store.data?.meta?.total ?? offers.value.length) : 0))
  const totalPages = computed(() => (loaded.value ? (store.data?.meta?.pageCount ?? 1) : 1))
  const chips = computed(() => catalogChips(state.value, options.value))

  /* Una página de la URL que ya no existe lleva a la última. */
  watch([busy, totalPages], () => {
    if (!busy.value && !failed.value && total.value && state.value.page > totalPages.value) {
      update({ ...state.value, page: totalPages.value }, true)
    }
  })

  const retry = () => Promise.all([loadList(), optionsFailed.value ? loadOptions() : undefined])

  return {
    state, update, options, optionsLoading, optionsFailed, loaded, busy, failed, offers, total, totalPages, chips, retry,
  }
}
