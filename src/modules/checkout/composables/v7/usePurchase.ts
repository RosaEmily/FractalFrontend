import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useCaptcha } from "@/shared/composables/useCaptcha";
import { ErrorCode } from "@/shared/constants/error-code";
import { isUncertainFailure, safeRequest } from "@/shared/utils/request";
import { getSessionUserId } from "@/shared/utils/session";
import type { PaymentMethod } from "../../models/checkout.model";
import { checkoutService } from "../../services/checkout.service";
import { useCartStore } from "../../stores/useCartStore";
import { formatMoney } from "../../utils/money";
import { useNotice } from "./useNotice";

/** Lo que responde la API cuando no hay pasarela: no se llegó a cobrar nada. */
const PAYMENTS_DISABLED = "EXTERNAL_SERVICE_ERROR";

const REQUEST_FAILED = "No pudimos completar la solicitud.";
const CART_CHECK_FAILED = "No pudimos validar tu carrito. Inténtalo de nuevo.";

/** Envío de la compra: mismas reglas de fallo que la pantalla anterior. */
export function usePurchase(method: () => PaymentMethod | null) {
  const router = useRouter();
  const cart = useCartStore();
  const { show, hide } = useNotice();

  /* Cada imagen admite UN intento: tras cualquier fallo se pide otra. */
  const captcha = useCaptcha();
  const captchaError = ref<string | null>(null);
  const canPay = computed(
    () => !captcha.enabled.value || (!!captcha.token.value && captcha.filled.value),
  );

  const paying = ref(false);
  /** 0: revisando el carrito · 1: cobrando · 2: registrada. */
  const stage = ref(0);
  /** El total que se está cobrando: el carrito se vacía antes de salir. */
  const charging = ref("");
  /** Sin respuesta fiable: el cobro puede haberse hecho. */
  const uncertainAt = ref<Date | null>(null);
  const mountedUserId = getSessionUserId("classroom");

  const stop = (message: string) => {
    paying.value = false;
    show(message);
  };

  const pay = async () => {
    const chosen = method();
    if (paying.value || !chosen) return;

    captchaError.value = null;
    // El aviso del intento anterior no debe acompañar al resultado de este.
    hide();
    if (!canPay.value) {
      captchaError.value = "Escribe el código de la imagen.";
      return;
    }

    // Antes del primer await: un doble clic llega mientras se valida.
    paying.value = true;
    stage.value = 0;
    charging.value = cart.totals ? formatMoney(cart.totals.total, cart.currency) : "";

    let ok = false;
    try {
      ok = await cart.validate();
    } catch {
      return stop(CART_CHECK_FAILED);
    }
    if (!ok && cart.validateFailed) return stop(CART_CHECK_FAILED);
    if (!ok) {
      stop("Revisa tu carrito: hay programas que ya no se pueden comprar.");
      router.push({ name: "checkout-cart" });
      return;
    }

    // Otra pestaña cambió de persona: se recarga antes de matricular a nadie.
    if (getSessionUserId("classroom") !== mountedUserId) {
      window.location.reload();
      return;
    }

    stage.value = 1;
    const { data, error } = await safeRequest(
      () => checkoutService.purchase(cart.offerIds, chosen.id, captcha.payload()),
      { showAlert: false },
    );

    // Copia ignorada o cancelada: la compra en curso decide el resultado.
    if (error?.code === ErrorCode.REQUEST_CANCELLED) return;

    if (!data) {
      paying.value = false;
      // Sesión vencida: el interceptor ya lleva al login.
      if (error?.httpCode === 401) return;
      void captcha.load();

      if (error?.code === ErrorCode.CAPTCHA_INVALID || error?.code === ErrorCode.CAPTCHA_REQUIRED) {
        captchaError.value = error.message;
      } else if (error?.httpCode === 429) {
        show("Demasiados intentos. Espera un momento y vuelve a intentarlo.");
      } else if (error?.httpCode === 503 && error.code === PAYMENTS_DISABLED) {
        show(error.message ?? REQUEST_FAILED);
      } else if (!error || isUncertainFailure(error)) {
        // No es un rechazo ni se limpia el carrito.
        uncertainAt.value = new Date();
      } else if (error.httpCode === 404 && error.code === "NOT_FOUND") {
        // Alumno sin ficha: se dice lo que responde la API.
        show(error.message ?? REQUEST_FAILED);
      } else if (error.code === "VALIDATION_ERROR") {
        show(error.message ?? REQUEST_FAILED);
        router.push({ name: "checkout-cart" });
      } else {
        rejected(chosen.id, error.code);
      }
      return;
    }

    if (data.payment_status !== "paid") {
      rejected(chosen.id, "declined");
      return;
    }

    stage.value = 2;
    cart.clear();
    router.replace({ name: "checkout-success", query: { enrollment: String(data.enrollment_id) } });
  };

  function rejected(methodId: number, code: string) {
    router.replace({
      name: "checkout-rejected",
      query: { method: String(methodId), code },
      state: { at: Date.now() },
    });
  }

  return { captcha, captchaError, canPay, paying, stage, charging, uncertainAt, pay };
}
