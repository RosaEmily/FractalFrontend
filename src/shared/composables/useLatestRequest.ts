/**
 * Evita que una respuesta lenta pise a una más nueva: cada `begin()` invalida
 * las anteriores. Usa el resultado como `const isCurrent = begin()` y consulta
 * `isCurrent()` tras el `await`.
 */
export function useLatestRequest() {
  let version = 0;
  return {
    begin: () => {
      const mine = ++version;
      return () => mine === version;
    },
    /** Invalida lo que esté en vuelo (p. ej. al desmontar). */
    cancel: () => void version++,
  };
}
