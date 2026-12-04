import { computed, type Ref } from "vue";
import { useRouter } from "vue-router";
import { useCartStore } from "@/modules/checkout/stores/useCartStore";
import { useSiteContact } from "./useSiteContact";
import type { Offer } from "../models/offer.model";

export function useProgramEnrollment(offer: Ref<Offer | null>) {
  const router = useRouter();
  const cart = useCartStore();

  /*
   * Cupo. `max_students` es NOT NULL con default 0 en la BD, así que **0 significa
   * "sin límite definido"**, no "sin vacantes": tratarlo como tope dejaría agotado
   * todo programa recién creado. Misma regla que aplica el backend al validar.
   */
  const soldOut = computed(() => {
    const o = offer.value;
    if (!o) return false;
    return o.max_students > 0 && o.enrolled_students_count >= o.max_students;
  });

  const inCart = computed(() => (offer.value ? cart.has(offer.value.id) : false));

  /*
   * Agrega al carrito y lleva al checkout. No compra: el alumno revisa el carrito
   * primero, y así puede sumar más programas (una matrícula admite varios).
   */
  const enroll = () => {
    if (!offer.value || soldOut.value) return;

    cart.add(offer.value);
    router.push({ name: "checkout-cart" });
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

  return { soldOut, inCart, enroll, openAdvisor, priceFormatted };
}
