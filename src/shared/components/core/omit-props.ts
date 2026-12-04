/**
 * Copia de las props sin las claves indicadas. Los core inputs usan `v-bind`
 * con todas sus props sobre el control de PrimeVue y las que son solo del
 * wrapper (label, mensajes) acababan como atributos del `<input>` nativo.
 */
export const omitProps = <T extends object>(
  props: T,
  keys: readonly string[],
): Partial<T> => {
  const copy = { ...(props as Record<string, unknown>) };
  for (const key of keys) delete copy[key];
  return copy as Partial<T>;
};

/** Props que solo dibuja el wrapper (etiqueta y mensajes), no el control. */
export const WRAPPER_PROPS = [
  "label",
  "hintLabel",
  "messageError",
  "messagesInfo",
] as const;
