import { CART_RESET_EVENT, CART_STORAGE_KEY } from "@/shared/constants/cart";

/**
 * Vacía el carrito guardado y avisa al store para que también suelte lo que
 * tiene en memoria. Se usa cuando la sesión del aula termina (logout o
 * caducidad): el siguiente visitante de ese equipo no debe heredar el pedido.
 */
export const wipeCartStorage = (): void => {
  try {
    sessionStorage.removeItem(CART_STORAGE_KEY);
    // Versión anterior: el carrito vivía en localStorage y sobrevivía a todo.
    localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Almacenamiento bloqueado: no hay nada que borrar.
  }
  window.dispatchEvent(new Event(CART_RESET_EVENT));
};
