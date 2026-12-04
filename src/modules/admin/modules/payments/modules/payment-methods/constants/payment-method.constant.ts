import type { PaymentMethodType } from "../dto/payment-method.dto";

export const PAYMENT_METHOD_TYPE_OPTIONS: { label: string; value: PaymentMethodType }[] = [
  { label: "Tarjeta", value: "card" },
  { label: "Billetera", value: "wallet" },
  { label: "Redirección", value: "redirect" },
];

export const PAYMENT_METHOD_TYPE_LABEL: Record<PaymentMethodType, string> = {
  card: "Tarjeta",
  wallet: "Billetera",
  redirect: "Redirección",
};

/** Tipo sugerido para los métodos habituales. */
export const SUGGESTED_TYPE: Record<string, PaymentMethodType> = {
  Yape: "wallet",
  Plin: "wallet",
  Niubiz: "card",
  Transferencia: "redirect",
  Efectivo: "redirect",
};
