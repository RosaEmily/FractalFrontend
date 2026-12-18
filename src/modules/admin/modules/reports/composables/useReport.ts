import { ErrorCode } from "@/shared/constants/error-code";
import { computed, inject, onBeforeUnmount, onMounted, provide, ref, type InjectionKey, type Ref } from "vue";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { safeRequest } from "@/shared/utils/request";
import { useFileExport, type ExportFormat } from "@/shared/composables/useFileExport";
import type { ReportFilters } from "../dto/report.dto";

/** Estado de error del reporte de la página, para que `report-layout` lo muestre sin tocar cada pantalla. */
export interface ReportErrorState {
  error: Ref<boolean>;
  retry: () => void;
}
const REPORT_ERROR: InjectionKey<ReportErrorState> = Symbol("report-error");
export const useReportError = () => inject(REPORT_ERROR, null);

/**
 * Carga de un reporte con filtros. Las 6 pantallas comparten el mismo ciclo
 * (cargar al montar → aplicar filtros → recargar), así que vive acá.
 */
export const useReport = <T>(
  fetcher: (filters: ReportFilters) => Promise<T | null>,
  /** Clave del reporte en `reports/{clave}/export`; sin ella no se ofrece exportar. */
  reportKey?: string,
) => {
  const data = ref<T | null>(null);
  const loading = ref<boolean>(true);
  const error = ref<boolean>(false);
  const filters = ref<ReportFilters>({});
  const latest = useLatestRequest();

  const load = async () => {
    const isCurrent = latest.begin();
    loading.value = true;
    error.value = false;
    const { data: resp, error: failed } = await safeRequest(
      () => fetcher(filters.value),
      { showAlert: false },
    );
    // Una respuesta lenta de filtros anteriores no pisa a la más nueva.
    if (!isCurrent()) return;
    // Si falla se avisa del error (con reintento) sin borrar lo ya cargado.
    if (failed) error.value = failed.code !== ErrorCode.REQUEST_CANCELLED;
    else data.value = resp ?? null;
    loading.value = false;
  };

  /** Reemplaza los filtros y recarga. */
  const apply = async (next: ReportFilters) => {
    filters.value = { ...filters.value, ...next };
    await load();
  };

  /*
   * La exportación la genera la API con el mismo servicio y los mismos filtros
   * del reporte en pantalla (los últimos aplicados), y respeta su tope de filas.
   */
  const { exporting, exportFile } = useFileExport();
  const exportReport = (format: ExportFormat) =>
    reportKey
      ? exportFile(`/reports/${reportKey}/export`, { ...filters.value }, format, reportKey)
      : Promise.resolve();

  provide(REPORT_ERROR, { error, retry: load });
  onMounted(load);
  onBeforeUnmount(latest.cancel);

  /*
   * Esqueleto solo en la primera carga. Al aplicar filtros el reporte anterior
   * se queda en pantalla (atenuado) mientras llega el nuevo: si se reemplazara
   * por el esqueleto, la página se acortaría y el navegador subiría el scroll.
   */
  const initializing = computed(() => loading.value && data.value === null);
  const refreshing = computed(() => loading.value && data.value !== null);

  return {
    data,
    loading,
    error,
    initializing,
    refreshing,
    filters,
    load,
    apply,
    exporting,
    exportReport,
  };
};
