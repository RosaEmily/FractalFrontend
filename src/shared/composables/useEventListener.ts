import { onBeforeUnmount, onMounted } from "vue";

type Target = Window | Document | HTMLElement;

/**
 * Registra un listener al montar y lo quita al desmontar, para no repetir el
 * par `onMounted`/`onBeforeUnmount` ni olvidar el `remove`.
 */
export function useEventListener<K extends keyof WindowEventMap>(
  target: Target | (() => Target),
  event: K,
  handler: (event: WindowEventMap[K]) => void,
  options?: AddEventListenerOptions | boolean,
): void {
  const resolve = () => (typeof target === "function" ? target() : target);
  onMounted(() => resolve().addEventListener(event, handler as EventListener, options));
  onBeforeUnmount(() => resolve().removeEventListener(event, handler as EventListener, options));
}
