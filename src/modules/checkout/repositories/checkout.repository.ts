import apiClient from "@/shared/helpers/axios/api-fractal";
import { ZONE_HEADER } from "@/shared/utils/session";
import type { ApiResponse } from "@/shared/interface/api-response";
import {
  CartLineAdapter,
  CartValidationAdapter,
  PaymentMethodAdapter,
} from "../adapters/checkout.adapter";
import type {
  CartLineDTO,
  CartValidationDTO,
  PaymentMethodDTO,
  PurchaseCaptchaDTO,
  PurchaseResultDTO,
} from "../dto/checkout.dto";
import type {
  CartLine,
  CartValidation,
  PaymentMethod,
  PurchaseResult,
} from "../models/checkout.model";

/** La compra es del alumno aunque el carrito se abra desde la web pública. */
const AS_STUDENT = { headers: { [ZONE_HEADER]: "classroom" } };

class CheckoutRepository {
  private readonly route = "checkout";

  async methods(): Promise<ApiResponse<PaymentMethod[]>> {
    const response = await apiClient.get<PaymentMethodDTO[]>(`${this.route}/methods`);
    return {
      ...response,
      data: response.data ? PaymentMethodAdapter.many(response.data) : null,
    };
  }

  /**
   * Revisa el carrito sin cobrar: cupo, recompra, moneda, importes y líneas.
   * Con sesión de alumno se valida contra su matrícula; si no, se usa la vista
   * previa pública (mismo cálculo, sin recompra).
   */
  async validate(
    offerIds: number[],
    asStudent: boolean,
  ): Promise<ApiResponse<CartValidation>> {
    const response = await apiClient.post<CartValidationDTO>(
      `${this.route}/${asStudent ? "validate" : "preview"}`,
      { offer_id: offerIds },
      asStudent ? AS_STUDENT : undefined,
    );
    return {
      ...response,
      data: response.data ? CartValidationAdapter.one(response.data) : null,
    };
  }

  /** "Completa tu formación": el backend excluye agotadas, carrito y matriculadas. */
  async recommendations(offerIds: number[]): Promise<ApiResponse<CartLine[]>> {
    const response = await apiClient.get<CartLineDTO[]>(
      `${this.route}/recommendations`,
      { ...AS_STUDENT, params: { offer_ids: offerIds } },
    );
    return {
      ...response,
      data: response.data ? CartLineAdapter.many(response.data) : null,
    };
  }

  async purchase(
    offerIds: number[],
    paymentMethodId: number,
    captcha: PurchaseCaptchaDTO,
  ): Promise<ApiResponse<PurchaseResult>> {
    return await apiClient.post<PurchaseResultDTO>(
      `${this.route}/purchase`,
      {
        offer_id: offerIds,
        payment_method_id: paymentMethodId,
        ...captcha,
      },
      /*
       * `background`: un fallo no debe sacar al usuario a /500 con el cobro
       * en duda; `pay.vue` decide qué mostrar. El timeout es mayor porque la
       * pasarela puede tardar más que los 10 s globales.
       */
      { ...AS_STUDENT, background: true, timeout: 60000 },
    );
  }
}

export const checkoutRepository = new CheckoutRepository();
