import { type Ref, unref } from "vue";
import { useEventListener } from "./useEventListener";

/**
 * Llama a `handler` al pulsar Escape en el documento, solo mientras `active`
 * sea verdadero. Se escucha en el documento porque el foco suele seguir en el
 * botón que abrió el diálogo.
 */
export function useEscapeKey(handler: () => void, active: Ref<boolean> | boolean = true): void {
  useEventListener(document, "keydown", (event) => {
    if (unref(active) && event.key === "Escape") handler();
  });
}
