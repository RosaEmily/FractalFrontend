import { checkoutRepository } from "../repositories/checkout.repository";
import type { PurchaseCaptchaDTO } from "../dto/checkout.dto";
import type {
  CartLine,
  CartValidation,
  PaymentMethod,
  PurchaseResult,
} from "../models/checkout.model";

class CheckoutService {
  async methods(): Promise<PaymentMethod[]> {
    const resp = await checkoutRepository.methods();
    return resp.data ?? [];
  }

  async validate(
    offerIds: number[],
    authenticated: boolean,
  ): Promise<CartValidation | null> {
    const resp = await checkoutRepository.validate(offerIds, authenticated);
    return resp.data;
  }

  async recommendations(offerIds: number[]): Promise<CartLine[]> {
    const resp = await checkoutRepository.recommendations(offerIds);
    return resp.data ?? [];
  }

  async purchase(
    offerIds: number[],
    paymentMethodId: number,
    captcha: PurchaseCaptchaDTO,
  ): Promise<PurchaseResult | null> {
    const resp = await checkoutRepository.purchase(
      offerIds,
      paymentMethodId,
      captcha,
    );
    return resp.data;
  }
}

export const checkoutService = new CheckoutService();
