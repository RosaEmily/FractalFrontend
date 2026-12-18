import type { DrawerProps } from "primevue/drawer";

export interface DrawerCoreProps {
  position?: DrawerProps["position"];
  ariaLabel?: string;
  blockScroll?: boolean;
  /** Clases extra para la máscara (fondo oscuro). */
  maskClass?: string;
}
