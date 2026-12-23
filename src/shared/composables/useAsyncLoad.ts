import { onBeforeUnmount, ref } from "vue";
import { ErrorCode } from "@/shared/constants/error-code";
import { safeRequest } from "@/shared/utils/request";
import { useLatestRequest } from "./useLatestRequest";
import { useServiceReload } from "./useServiceStatus";

interface AsyncLoadOptions {
  /** Alerta global de `safeRequest` ante un fallo. Por defecto sí. */
  showAlert?: boolean;
}

/**
 * Carga de una sola petición con estados `loading`/`failed`.
 *
 * - Una respuesta lenta no pisa a una más nueva (`useLatestRequest`).
 * - Una petición CANCELADA por deduplicación no es un fallo: se descarta sin
 *   tocar `failed` ni `data`; la respuesta buena llega por la que la reemplazó.
 * - Si falla, `data` conserva el último valor bueno.
 * - `refresh` recarga sin volver a `loading` (sin parpadeo de skeleton).
 */
export function useAsyncLoad<T, A extends unknown[] = []>(
  fetcher: (...args: A) => Promise<T>,
  { showAlert = true }: AsyncLoadOptions = {},
) {
  const data = ref<T | null>(null);
  const loading = ref(true);
  const failed = ref(false);
  const latest = useLatestRequest();

  let lastArgs: A | null = null;

  const execute = async (silent: boolean, args: A) => {
    lastArgs = args;
    const isCurrent = latest.begin();
    if (!silent) loading.value = true;
    failed.value = false;
    const result = await safeRequest(() => fetcher(...args), { showAlert });
    if (!isCurrent()) return;
    if (result.error?.code === ErrorCode.REQUEST_CANCELLED) return;

    failed.value = !!result.error;
    if (!result.error) data.value = result.data as T;
    loading.value = false;
  };

  onBeforeUnmount(latest.cancel);
  // Si falló y la API vuelve a intentarse, se repite la misma lectura.
  useServiceReload(() =>
    failed.value && lastArgs ? execute(data.value !== null, lastArgs) : undefined,
  );

  return {
    data,
    loading,
    failed,
    run: (...args: A) => execute(false, args),
    refresh: (...args: A) => execute(true, args),
    cancel: latest.cancel,
  };
}
