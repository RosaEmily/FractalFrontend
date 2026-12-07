import { ref } from "vue";
import { BusinessError } from "@/shared/errors/business.error";
import apiFractal from "@/shared/helpers/axios/api-fractal";
import { useToastStore } from "@/shared/stores/useToastStore";
import { saveBlob } from "@/shared/utils/download";

export type ExportFormat = "csv" | "xlsx";

/** Sin `page`/`limit`: el backend exporta todo el resultado filtrado, hasta su tope de filas. */
const ignored = new Set(["page", "limit", "paginate", "format"]);

/**
 * Descarga un CSV o Excel generado por la API.
 *
 * El archivo lo arma el backend con los mismos filtros y permisos que la
 * pantalla; acá solo se pide, se guarda y se avisa si falla (p. ej. 422 porque
 * el resultado supera el máximo de filas).
 */
export const useFileExport = () => {
  const exporting = ref(false);
  const toast = useToastStore();

  const exportFile = async (
    path: string,
    params: Record<string, unknown>,
    format: ExportFormat,
    fallbackName: string,
    columns?: string[] | null,
  ): Promise<void> => {
    if (exporting.value) return;
    exporting.value = true;

    try {
      const clean = Object.fromEntries(
        Object.entries(params).filter(
          ([key, value]) =>
            !ignored.has(key) && value !== undefined && value !== null && value !== "",
        ),
      );

      const { blob, filename } = await apiFractal.getFile(path, {
        params: {
          ...clean,
          format,
          // Encabezados separados por `|`: ninguno lleva ese carácter.
          ...(columns?.length ? { columns: columns.join("|") } : {}),
        },
        // Generar un Excel tarda más que un GET normal; sin salto a la pantalla de error.
        timeout: 60000,
        background: true,
      });

      saveBlob(
        blob,
        filename ?? `${fallbackName}-${new Date().toISOString().slice(0, 10)}.${format}`,
      );
    } catch (error) {
      if (error === null) return;

      toast.showToastError({
        summary: "No se pudo exportar",
        detail:
          error instanceof BusinessError && error.message
            ? error.message
            : "Ocurrió un error al generar el archivo. Inténtalo de nuevo.",
        life: 6000,
      });
    } finally {
      exporting.value = false;
    }
  };

  return { exporting, exportFile };
};
