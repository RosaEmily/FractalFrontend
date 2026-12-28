import { ref } from "vue";

/*
 * Aviso de la compra v7 (el de la maqueta). Vive fuera de las pantallas para
 * sobrevivir al salto de un paso a otro ("Revisa tu carrito…").
 */
const DURATION_MS = 8_000;
const notice = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;

export function useNotice() {
  const hide = () => {
    clearTimeout(timer);
    notice.value = "";
  };
  const show = (text: string) => {
    hide();
    notice.value = text;
    timer = setTimeout(hide, DURATION_MS);
  };
  return { notice, show, hide };
}
