import { useTemplateRef } from "vue";
import { mdiStar, mdiStarOutline } from "@mdi/js";
import type { BulkAction } from "@/modules/admin/components/Section/list/types";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";

/**
 * Acciones "Destacar" y "Quitar destacado" sobre las filas marcadas de un
 * listado. La página debe poner `ref="listRef"` en su `SectionList`.
 */
export function useBulkFeature<T>(
  send: (ids: (number | string)[], rows: T[], featured: boolean) => Promise<unknown>,
) {
  const listRef = useTemplateRef<{ refresh: () => void; clearSelection: () => void }>("listRef");
  const toastStore = useToastStore();
  let busy = false;

  const run = async (ids: (number | string)[], rows: T[], featured: boolean) => {
    if (busy) return;
    busy = true;
    try {
      const { status, error } = await safeRequest(() => send(ids, rows, featured), { showAlert: false });
      if (status) {
        toastStore.showToastSuccess({
          summary: "Destacados",
          detail: featured
            ? "Los registros seleccionados se destacaron correctamente."
            : "Los registros seleccionados ya no están destacados.",
        });
        listRef.value?.clearSelection();
        listRef.value?.refresh();
      } else if (error?.httpCode === 409) {
        toastStore.showToastError({ detail: error.message });
        listRef.value?.refresh();
      } else {
        toastStore.showToastError({ detail: error?.message || "No se pudo actualizar el destacado." });
      }
    } finally {
      busy = false;
    }
  };

  const actions: BulkAction[] = [
    { label: "Destacar", icon: mdiStar, handler: (ids, rows) => run(ids, rows as T[], true) },
    { label: "Quitar destacado", icon: mdiStarOutline, handler: (ids, rows) => run(ids, rows as T[], false) },
  ];

  return { listRef, actions };
}
