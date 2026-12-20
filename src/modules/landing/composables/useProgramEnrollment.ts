import { computed, type Ref } from "vue";
import { useRouter } from "vue-router";
import { useCartStore } from "@/modules/checkout/stores/useCartStore";
import { useSiteContact } from "./useSiteContact";
import type { Offer } from "../models/offer.model";

export function useProgramEnrollment(offer: Ref<Offer | null>) {
  const router = useRouter();
  const cart = useCartStore();

  // El cupo agotado lo decide el backend (`is_sold_out`); el front solo lo lee.
  const soldOut = computed(() => offer.value?.is_sold_out ?? false);

  /*
   * `enrollment_open` lo calcula el backend con la misma regla del checkout
   * (ventana de matrícula). Un programa "En curso" con matrícula abierta sí se compra.
   */
  const enrollmentClosed = computed(() => offer.value?.enrollment_open === false);
  const canBuy = computed(() => !soldOut.value && !enrollmentClosed.value);

  /** Programas en el carrito, para decirle al visitante qué lleva. */
  const cartCount = computed(() => cart.count);

  const inCart = computed(() => (offer.value ? cart.has(offer.value.id) : false));

  /*
   * "Inscribirme ahora" empieza una compra con SOLO este programa, y lleva al
   * checkout. Si ya está en el carrito, lo muestra tal cual (sin vaciarlo).
   * No compra: el alumno revisa el pedido primero.
   */
  const enroll = () => {
    if (!offer.value || !canBuy.value) return;

    if (!inCart.value) cart.replace(offer.value.id);
    router.push({ name: "checkout-cart" });
  };

  /** Suma el programa a lo que ya hay y se queda en la ficha, para seguir mirando. */
  const addToCart = () => {
    if (!offer.value || !canBuy.value) return;

    cart.add(offer.value.id);
  };

  /** Lo saca del carrito sin salir de la ficha: se puede volver a agregar al instante. */
  const removeFromCart = () => {
    if (offer.value) cart.remove(offer.value.id);
  };

  /** Consulta por WhatsApp con el programa ya mencionado, para no repetirlo. */
  const { advisorHref: siteAdvisorHref } = useSiteContact();
  const advisorHref = computed(() =>
    siteAdvisorHref(`Hola, quiero información sobre el programa ${offer.value?.name ?? ""}`.trim()),
  );

  // `window` no existe en el scope del template: la apertura va en una función.
  const openAdvisor = () => window.open(advisorHref.value, "_blank", "noopener");

  /*
   * `price` ya viene FORMATEADO por la API con el símbolo de SU moneda
   * ("S/ 199.99", "$ 50.00"). Antes se le anteponía "S/" fijo: salía
   * "S/ S/ 199.99", y un programa en dólares se leía en soles.
   */
  const priceFormatted = computed(() => offer.value?.price || "—");

  return { soldOut, enrollmentClosed, canBuy, inCart, cartCount, enroll, addToCart, removeFromCart, openAdvisor, priceFormatted };
}
