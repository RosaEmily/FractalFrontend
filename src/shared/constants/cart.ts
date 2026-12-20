/** Clave del carrito en `sessionStorage`: vive en la pestaña, no en el navegador. */
export const CART_STORAGE_KEY = "fractal.cart";

/** Un carrito sin tocar más de 7 días se descarta, aunque la pestaña siga abierta. */
export const CART_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Aviso al store para que vacíe su memoria cuando la sesión termina. */
export const CART_RESET_EVENT = "fractal:cart-reset";
