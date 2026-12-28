import { ErrorCode } from "@/shared/constants/error-code";
import { defineStore } from "pinia";
import { ref } from "vue";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { safeRequest } from "@/shared/utils/request";
import { offerService } from "../services/offer.service";
import type { Offer } from "../models/offer.model";

export const useOfferDetailStore = defineStore("landing-offer-detail", () => {
  const data = ref<Offer | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  /** La API respondió 404: no es un fallo que se arregle reintentando. */
  const notFound = ref(false);

  const latest = useLatestRequest();

  async function fetch(id: number) {
    const isCurrent = latest.begin();
    loading.value = true;
    error.value = null;
    notFound.value = false;
    // Sin esto, un fallo dejaría a la vista el detalle anterior bajo la URL nueva.
    data.value = null;
    const { data: result, status, error: failure } = await safeRequest(
      () => offerService.get(id),
      { showAlert: false },
    );
    if (status) data.value = result;
    else if (failure?.code !== ErrorCode.REQUEST_CANCELLED) {
      error.value = "No se pudo cargar el programa.";
      notFound.value = failure?.httpCode === 404;
    }
    // Una petición cancelada la reemplazó otra más nueva: esa es la que cierra el loading.
    if (isCurrent()) loading.value = false;
  }

  return { data, loading, error, notFound, fetch };
});
