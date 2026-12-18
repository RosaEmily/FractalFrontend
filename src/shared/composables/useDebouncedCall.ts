import { onScopeDispose, getCurrentScope } from "vue";

/** Ejecuta `fn` tras `delay` ms sin nuevas llamadas; cancela al destruir el scope. */
export function useDebouncedCall<A extends unknown[]>(
  fn: (...args: A) => unknown,
  delay: number,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
  };

  const schedule = (...args: A) => {
    cancel();
    timer = setTimeout(() => {
      timer = undefined;
      fn(...args);
    }, delay);
  };

  if (getCurrentScope()) onScopeDispose(cancel);

  return { schedule, cancel };
}
