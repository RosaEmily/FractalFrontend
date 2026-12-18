import { defineStore } from "pinia";
import { ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { offerService } from "../services/offer.service";
import type { Offer } from "../models/offer.model";

export const useOfferDetailStore = defineStore("landing-offer-detail", () => {
  const data = ref<Offer | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  let version = 0;

  async function fetch(id: number) {
    const mine = ++version;
    loading.value = true;
    error.value = null;
    // Sin esto, un fallo dejaría a la vista el detalle anterior bajo la URL nueva.
    data.value = null;
    const { data: result, status, error: failure } = await safeRequest(
      () => offerService.get(id),
      { showAlert: false },
    );
    if (status) data.value = result;
    else if (failure?.code !== "REQUEST_CANCELLED") error.value = "No se pudo cargar el programa.";
    // Una petición cancelada la reemplazó otra más nueva: esa es la que cierra el loading.
    if (mine === version) loading.value = false;
  }

  return { data, loading, error, fetch };
});
