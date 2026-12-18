import { ErrorCode } from "@/shared/constants/error-code";
import { defineStore } from "pinia";
import { ref } from "vue";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { safeRequest } from "@/shared/utils/request";
import { offerService } from "../services/offer.service";
import type { OfferList } from "../models/offer.model";
import type { OfferQueryParams } from "../models/offer-query.model";

export const useOfferStore = defineStore("landing-offers", () => {
  const data = ref<OfferList | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const latest = useLatestRequest();

  async function fetch(params?: OfferQueryParams) {
    loading.value = true;
    error.value = null;
    const isCurrent = latest.begin();
    const { data: result, status, error: failure } = await safeRequest(
      () => offerService.list(params),
      { showAlert: false },
    );
    if (status) data.value = result;
    // Cancelada = otra consulta más nueva la reemplazó: no es un error ni cierra el loading.
    else if (failure?.code !== ErrorCode.REQUEST_CANCELLED) error.value = "No se pudo cargar los programas.";
    if (isCurrent()) loading.value = false;
  }

  return { data, loading, error, fetch };
});
