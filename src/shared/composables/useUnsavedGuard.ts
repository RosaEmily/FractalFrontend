import { computed, type Ref } from "vue";
import { onBeforeRouteLeave } from "vue-router";
import { useConfirmStore } from "@/shared/stores/useConfirmStore";
import { useEventListener } from "@/shared/composables/useEventListener";
import { hasSession } from "@/shared/utils/session";

/** Avisa antes de perder cambios: al salir de la pantalla, recargar o cambiar de selección. */
export function useUnsavedGuard(dirty: () => boolean) {
  const confirmStore = useConfirmStore();

  const confirmDiscard = () =>
    new Promise<boolean>((resolve) => {
      confirmStore.showConfirm({
        header: "Cambios sin guardar",
        message: "Si continúas se perderá lo que escribiste. ¿Quieres continuar?",
        acceptLabel: "Descartar cambios",
        rejectLabel: "Seguir editando",
        acceptProps: { severity: "danger" },
        defaultFocus: "reject",
        accept: () => resolve(true),
        reject: () => resolve(false),
        onHide: () => resolve(false),
      });
    });

  onBeforeRouteLeave((to) => {
    if (!dirty()) return true;
    // Con la sesión cerrada ya no se puede guardar: el login debe poder abrirse.
    if (to.name === "classroom-login" && !hasSession("classroom")) return true;
    if (to.name === "login" && !hasSession("admin")) return true;
    return confirmDiscard();
  });
  useEventListener(window, "beforeunload", (event) => {
    if (dirty()) event.preventDefault();
  });

  /** Selección (p. ej. el curso) que con cambios pendientes solo cambia si se confirma. */
  const guarded = <T>(source: Ref<T>) =>
    computed<T>({
      get: () => source.value,
      set: (value) => {
        if (value === source.value) return;
        if (!dirty()) {
          source.value = value;
          return;
        }
        void confirmDiscard().then((ok) => {
          if (ok) source.value = value;
        });
      },
    });

  return { guarded };
}
