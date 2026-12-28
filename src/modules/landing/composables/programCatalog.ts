import { safeRequest } from '@/shared/utils/request'
import { offerService } from '../services/offer.service'
import { offerFiltersService } from '../services/offer-filters.service'

/**
 * Programas para los selectores públicos. Salen de `offers/filters`
 * (`programs`); si la API aún no los envía, del listado de ofertas.
 * `programs` es `null` cuando no se pudieron cargar.
 */
export async function loadProgramCatalog() {
  const { data: filters } = await safeRequest(() => offerFiltersService.get(), { showAlert: false })
  if (filters?.programs) return { filters, programs: filters.programs }
  const { data } = await safeRequest(() => offerService.list({ limit: '48' }), { showAlert: false })
  return { filters, programs: data ? data.offers.map(({ id, name }) => ({ id, name })) : null }
}
