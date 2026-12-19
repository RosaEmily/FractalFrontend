import { onMounted, ref } from "vue";

/**
 * Carga del registro de una pantalla de edición.
 *
 * `edit()` devuelve `null` si falla (red caída, 404). Sin este estado la
 * pantalla abría el formulario VACÍO y editable y lo rellenaba al llegar los
 * datos (o nunca). Con `loadFailed` el formulario muestra un error con
 * "Reintentar" y jamás los campos vacíos.
 */
export function useEditLoad<T>(
  fetcher: () => Promise<T | null | undefined>,
  apply: (resp: T) => void | Promise<void>,
) {
  const loadingData = ref(true);
  const loadFailed = ref(false);

  let seq = 0;

  const load = async () => {
    const mine = ++seq;
    loadingData.value = true;
    loadFailed.value = false;
    let ok = false;
    try {
      const resp = await fetcher();
      if (resp) {
        await apply(resp);
        ok = true;
      }
    } catch {
      ok = false;
    }
    // Una carga más nueva (reintento) manda: la tardía no pisa su resultado.
    if (mine !== seq) return;
    loadFailed.value = !ok;
    loadingData.value = false;
  };

  onMounted(load);

  return { loadingData, loadFailed, load };
}
