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
}

export interface CartValidationDTO {
  valid: boolean;
  problems: CartProblem[];
  totals: CartTotals;
  lines: CartLineDTO[];
}

export type PurchaseResultDTO = PurchaseResult;
