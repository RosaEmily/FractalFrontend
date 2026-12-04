import { reactive } from "vue";

/** Devuelve el nombre de quien ya usa el valor, o `null` si está libre. */
export type DuplicateFinder = (value: string) => Promise<string | null>;

/**
 * Avisa "Ya existe: <nombre>" al salir de un campo, sin bloquear el envío: la
 * API sigue siendo quien decide. Un fallo de red se ignora en silencio.
 */
export function useDuplicateCheck() {
  const duplicates = reactive<Record<string, string | null>>({});
  const sequence: Record<string, number> = {};

  const clear = (key: string) => {
    sequence[key] = (sequence[key] ?? 0) + 1;
    duplicates[key] = null;
  };

  /** `original` es el valor guardado al editar: no cuenta como duplicado de sí mismo. */
  const check = async (
    key: string,
    value: string | null | undefined,
    finder: DuplicateFinder,
    original?: string | null,
  ) => {
    const current = (value ?? "").trim();
    clear(key);
    if (!current || current === (original ?? "").trim()) return;

    const ticket = sequence[key];
    try {
      const name = await finder(current);
      // Una respuesta tardía no debe pisar lo escrito después.
      if (sequence[key] === ticket) {
        duplicates[key] = name ? `Ya existe: ${name}` : null;
      }
    } catch {
      /* Sin conexión o sin permiso: el servidor validará al guardar. */
    }
  };

  return { duplicates, check, clear };
}
