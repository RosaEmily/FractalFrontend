import { describe, expect, it } from "vitest";
import { formatMoney as catalogMoney } from "@/shared/utils/catalog-ux";
import { formatMoney as checkoutMoney } from "@/modules/checkout/utils/money";
import { formatMoney as classroomMoney } from "@/modules/classroom/utils/format";
import { formatCurrency } from "@/shared/components/ui/grid/utils/format";
import { formatMoney } from "@/shared/utils/format";

// Fija la salida de cada wrapper: comparten base, pero no locale ni valor vacío.
describe("formatMoney por módulo", () => {
  it("catalog-ux: en-US, símbolo opcional, vacío ''", () => {
    expect(catalogMoney(1250, "S/")).toBe("S/ 1,250.00");
    expect(catalogMoney(1250, null)).toBe("1,250.00");
    expect(catalogMoney(1250.5, "$", 0)).toBe("$ 1,251");
    expect(catalogMoney(null, "S/")).toBe("");
    expect(catalogMoney(undefined, "S/")).toBe("");
    expect(catalogMoney(Number.NaN, "S/")).toBe("");
  });

  it("checkout: es-PE, S/ por defecto", () => {
    expect(checkoutMoney(1250)).toBe("S/ 1,250.00");
    expect(checkoutMoney(1234567.891)).toBe("S/ 1,234,567.89");
    expect(checkoutMoney(99, "US$")).toBe("US$ 99.00");
    expect(checkoutMoney(99, "S/", 0)).toBe("S/ 99");
    expect(checkoutMoney(Number.NaN)).toBe("S/ NaN");
  });

  it("classroom: es-PE, S/ por defecto, vacío '—'", () => {
    expect(classroomMoney(1250)).toBe("S/ 1,250.00");
    expect(classroomMoney(1250, "")).toBe(" 1,250.00");
    expect(classroomMoney(10, "US$", 0)).toBe("US$ 10");
    expect(classroomMoney(null)).toBe("—");
    expect(classroomMoney(undefined)).toBe("—");
  });

  it("base: mismas salidas con sus opciones", () => {
    expect(formatMoney(1250, { symbol: "S/" })).toBe("S/ 1,250.00");
    expect(formatMoney(null, { symbol: "S/", empty: "—" })).toBe("—");
    expect(formatMoney("12.5", { symbol: "$" })).toBe("$ 12.50");
  });

  it("grid formatCurrency: símbolo por defecto, posición y vacío", () => {
    const row = { price: 1250.5, cur: "$", int: 10, none: null };
    const col = (extra: object) => ({ field: "price", type: "currency", ...extra }) as never;
    expect(formatCurrency(col({}), row as never)).toBe("S/ 1,250.50");
    expect(formatCurrency(col({ currency: { key: "cur" } }), row as never)).toBe("$ 1,250.50");
    expect(formatCurrency(col({ currency: { symbol: "€", position: "right" } }), row as never)).toBe("1,250.50 €");
    expect(formatCurrency(col({ field: "int" }), row as never)).toBe("S/ 10");
    expect(formatCurrency(col({ field: "none" }), row as never)).toBe("S/ ");
  });

  it("ProgramSummary: es-PE con símbolo del prop", () => {
    expect(formatMoney(1250, { symbol: "S/" })).toBe("S/ 1,250.00");
  });
});
