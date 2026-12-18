import { type Ref, onBeforeUnmount, watch } from "vue";
import { lockBodyScroll, unlockBodyScroll } from "@/shared/utils/scroll-lock";

/**
 * Bloquea el scroll del `<body>` mientras `locked` sea verdadero y lo libera
 * al desmontar, para que una navegación con el diálogo abierto no lo deje fijo.
 */
export function useBodyScrollLock(locked: Ref<boolean>): void {
  let mine = false;
  const set = (on: boolean) => {
    if (on === mine) return;
    mine = on;
    if (on) lockBodyScroll();
    else unlockBodyScroll();
  };
  watch(locked, set);
  onBeforeUnmount(() => set(false));
}
