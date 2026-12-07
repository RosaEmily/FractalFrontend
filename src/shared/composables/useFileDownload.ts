import { ref } from "vue";
import { BusinessError } from "@/shared/errors/business.error";
import apiFractal from "@/shared/helpers/axios/api-fractal";
import { useToastStore } from "@/shared/stores/useToastStore";
import { saveBlob } from "@/shared/utils/download";

/**
 * Descarga un archivo que genera la API (p. ej. el PDF de un certificado) y lo
 * guarda con el nombre que ella propone. Avisa si falla.
 */
export const useFileDownload = () => {
  const downloading = ref(false);
  const toast = useToastStore();

  const download = async (path: string, fallbackName: string): Promise<void> => {
    if (downloading.value) return;
    downloading.value = true;

    try {
      const { blob, filename } = await apiFractal.getFile(path, {
        timeout: 60000,
        background: true,
      });
      saveBlob(blob, filename ?? fallbackName);
    } catch (error) {
      if (error === null) return;

      toast.showToastError({
        summary: "No se pudo descargar",
        detail:
          error instanceof BusinessError && error.message
            ? error.message
            : "Ocurrió un error al generar el archivo. Inténtalo de nuevo.",
        life: 6000,
      });
    } finally {
      downloading.value = false;
    }
  };

  return { downloading, download };
};
