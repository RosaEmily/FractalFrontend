import { formatMoney as formatMoneyBase } from "@/shared/utils/format";
import type { CartCurrency } from "../models/checkout.model";

/**
 * Formatea un importe con la moneda configurada de la oferta.
 *
 * Símbolo y decimales los entrega el API (la moneda de la oferta o, si no tiene, la
 * del sistema): el front solo pinta. Sin moneda (carrito aún sin validar) se muestra
 * solo el número.
 */
export const formatMoney = (
  amount: number,
  currency?: Pick<CartCurrency, "symbol" | "decimalPlaces"> | null,
): string => {
  const value = formatMoneyBase(amount, { decimals: currency?.decimalPlaces ?? 2 });
  return currency ? `${currency.symbol} ${value}` : value;
};
