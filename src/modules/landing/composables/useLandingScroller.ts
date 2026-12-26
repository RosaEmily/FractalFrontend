import { inject, ref, type InjectionKey, type Ref } from "vue";

/** En la landing no se desplaza la ventana sino este contenedor, bajo el header. */
export const landingScrollerKey: InjectionKey<Ref<HTMLElement | null>> = Symbol("landing-scroller");

export const useLandingScroller = () => inject(landingScrollerKey, ref(null));
