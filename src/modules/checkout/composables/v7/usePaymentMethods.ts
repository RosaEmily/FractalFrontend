import { ref } from "vue";
import { useServiceReload } from "@/shared/composables/useServiceStatus";
import { ErrorCode } from "@/shared/constants/error-code";
import { safeRequest } from "@/shared/utils/request";
import type { PaymentMethod } from "../../models/checkout.model";
import { checkoutService } from "../../services/checkout.service";

/** Métodos activos, con sus estados de carga y fallo. */
export function usePaymentMethods() {
  const methods = ref<PaymentMethod[]>([]);
  const loading = ref(true);
  const failed = ref(false);

  const load = async () => {
    loading.value = true;
    const { data, error } = await safeRequest(() => checkoutService.methods(), { showAlert: false });
    // Reemplazada por otra petición más nueva: esa es la que decide qué se pinta.
    if (!data && error?.code === ErrorCode.REQUEST_CANCELLED) return false;
    failed.value = !data;
    methods.value = data ?? [];
    loading.value = false;
    return true;
  };

  useServiceReload(() => (failed.value ? load() : undefined));

  return { methods, loading, failed, load };
}
