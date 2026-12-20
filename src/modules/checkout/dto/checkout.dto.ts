import type {
  CartTotals,
  CartProblem,
  PaymentMethodType,
  PurchaseResult,
} from "../models/checkout.model";

export interface PaymentMethodDTO {
  id: number;
  name: string;
  description: string | null;
  type: PaymentMethodType;
  sort_order: number;
}

/** Moneda configurada de la oferta (tabla `currencies`). */
export interface CartCurrencyDTO {
  id: number | null;
  code: string;
  symbol: string;
  decimal_places: number;
}

export interface CartLineDTO {
  offer_id: number;
  name: string;
  prefix: string;
  image_url: string;
  type: "course" | "learning_path";
  is_path: boolean;
  kind: string;
  meta: string;
  price: number;
  currency_id: number;
  currency: CartCurrencyDTO;
}

export interface CartValidationDTO {
  valid: boolean;
  problems: CartProblem[];
  totals: CartTotals | null;
  lines: CartLineDTO[];
}

export type PurchaseResultDTO = PurchaseResult;

/** Captcha de la compra: una imagen, un intento. */
export interface PurchaseCaptchaDTO {
  captcha_token?: string;
  captcha_answer?: string;
}
