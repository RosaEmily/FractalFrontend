import { formatMoney } from "../../utils/money";

/** Símbolo de una moneda que la constancia solo trae como código (PEN, USD). */
export const symbolOf = (code?: string | null): string | undefined => {
  if (!code) return undefined;
  try {
    return new Intl.NumberFormat("es-PE", {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value;
  } catch {
    return undefined;
  }
};

export const moneyByCode = (amount: number, code?: string | null): string => {
  const symbol = symbolOf(code);
  return formatMoney(amount, symbol ? { symbol, decimalPlaces: 2 } : null);
};
