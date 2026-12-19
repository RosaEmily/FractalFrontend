/** Cómo cobra un método: decide qué pantalla de pago se muestra. */
export type PaymentMethodType = "card" | "wallet" | "redirect";

export interface PaymentMethod {
  id: number;
  name: string;
  description: string;
  type: PaymentMethodType;
  sort_order: number;
}

/** Moneda configurada de la oferta: símbolo y decimales vienen de la base de datos. */
export interface CartCurrency {
  id: number | null;
  code: string;
  symbol: string;
  decimalPlaces: number;
}

/**
 * Una línea del carrito, tal como la devuelve el backend (`lines`).
 *
 * El carrito local solo guarda ids; nombre, precio, imagen, tipo y resumen
 * llegan calculados. `isPath` y `kind` salen del `type` de la oferta.
 */
export interface CartLine {
  offerId: number;
  name: string;
  prefix: string;
  imageUrl: string;
  type: "course" | "learning_path";
  isPath: boolean;
  kind: string;
  meta: string;
  price: number;
  currencyId: number;
  currency: CartCurrency;
}

/** Motivo por el que una línea del carrito no se puede comprar. */
export interface CartProblem {
  offer_id: number | null;
  code: "not_found" | "sold_out" | "already_enrolled" | "mixed_currency" | "enrollment_not_open" | "enrollment_closed" | "course_already_active" | "schedule_conflict";
  message: string;
}

/** Importes calculados por el backend: el front nunca recalcula el IGV. */
export interface CartTotals {
  subtotal: number;
  total: number;
  base: number;
  igv: number;
  igv_rate: number;
}

export interface CartValidation {
  valid: boolean;
  problems: CartProblem[];
  totals: CartTotals | null;
  lines: CartLine[];
}

export interface PurchaseResult {
  enrollment_id: number;
  total_amount: number;
  payment_status: string;
}
