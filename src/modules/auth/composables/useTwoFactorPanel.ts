import { computed, onMounted, ref } from "vue";
import dayjs from "dayjs";
import "dayjs/locale/es";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import mfaService from "../services/mfa.service";
import type { FactorsOverview } from "../models/mfa.model";

export const TOTAL_RECOVERY_CODES = 10;

/**
 * Estado de la tarjeta «Verificación en dos pasos» del perfil: resumen de
 * factores, activar (asistente), desactivar y regenerar los códigos.
 *
 * Desactivar y regenerar NO piden nada aquí: llaman al API y, si hace falta
 * reconfirmar, el interceptor abre el diálogo global.
 */
export const useTwoFactorPanel = () => {
  const toast = useToastStore();

  const overview = ref<FactorsOverview | null>(null);
  const loading = ref(true);
  const failed = ref(false);
  const setupOpen = ref(false);
  /** Acción que espera confirmación inline («¿Seguro?»). */
  const confirming = ref<"disable" | "regenerate" | null>(null);
  const busy = ref(false);
  /** Códigos recién generados, a la vista hasta que la persona confirme que los guardó. */
  const freshCodes = ref<string[]>([]);

  const load = async () => {
    loading.value = true;
    failed.value = false;
    const { data } = await safeRequest(() => mfaService.factors(), {
      showAlert: false,
    });
    loading.value = false;
    if (data) overview.value = data;
    else failed.value = true;
  };

  const since = computed(() => {
    const factor = overview.value?.factors.find((f) => f.status === "active");
    return factor?.confirmed_at
      ? dayjs(factor.confirmed_at).locale("es").format("D MMM YYYY")
      : null;
  });

  /** Quedan pocos códigos de recuperación: se avisa en ámbar. */
  const low = computed(() => (overview.value?.recovery_codes_left ?? 0) <= 2);

  const startSetup = () => {
    confirming.value = null;
    setupOpen.value = true;
  };

  const finishSetup = async () => {
    setupOpen.value = false;
    await load();
  };

  const disable = async () => {
    busy.value = true;
    // Con alerta: un fallo real (no la cancelación de la reconfirmación) se avisa.
    const { status } = await safeRequest(() => mfaService.disableOtpEmail());
    busy.value = false;
    confirming.value = null;
    if (!status) return;
    toast.showToastSuccess({
      detail: "Verificación en dos pasos desactivada.",
    });
    await load();
  };

  const regenerate = async () => {
    busy.value = true;
    const { data } = await safeRequest(() => mfaService.regenerateRecovery());
    busy.value = false;
    confirming.value = null;
    if (!data) return;
    freshCodes.value = data.recovery_codes;
  };

  const savedFreshCodes = async () => {
    freshCodes.value = [];
    await load();
  };

  onMounted(load);

  return {
    overview,
    loading,
    failed,
    setupOpen,
    confirming,
    busy,
    freshCodes,
    since,
    low,
    load,
    startSetup,
    finishSetup,
    disable,
    regenerate,
    savedFreshCodes,
  };
};
