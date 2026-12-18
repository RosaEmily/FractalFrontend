import { defineStore } from "pinia";
import { ref } from "vue";
import { lockBodyScroll, unlockBodyScroll } from "@/shared/utils/scroll-lock";
import type { LoadingDetails } from "@/shared/interface/loading";
export const useLoadingStore = defineStore("loading-store", () => {
  // Estado
  const loading = ref(false);
  const loadingDetails = ref<LoadingDetails>({ type: "spinner" });

  // Acciones
  function setLoading(value: boolean) {
    loading.value = value;
  }

  function start(detail: LoadingDetails = { type: "spinner" }) {
    loadingDetails.value = detail;
    // Un `start` repetido sin `finish` no debe sumar otro bloqueo.
    if (!loading.value) lockBodyScroll();
    setLoading(true);
  }

  function finish() {
    if (loading.value) unlockBodyScroll();
    setLoading(false);
    loadingDetails.value = { type: "spinner" };
  }

  return {
    loading,
    loadingDetails,
    setLoading,
    start,
    finish,
  };
});
