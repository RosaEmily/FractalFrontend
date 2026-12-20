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

  it("checkout: símbolo y decimales de la moneda configurada, sin valores fijos", () => {
    const pen = { symbol: "S/", decimalPlaces: 2 };
    expect(checkoutMoney(1250, pen)).toBe("S/ 1,250.00");
    expect(checkoutMoney(1234567.891, pen)).toBe("S/ 1,234,567.89");
    expect(checkoutMoney(99, { symbol: "US$", decimalPlaces: 2 })).toBe("US$ 99.00");
    expect(checkoutMoney(99, { symbol: "¥", decimalPlaces: 0 })).toBe("¥ 99");
    // Sin moneda no se inventa un símbolo.
    expect(checkoutMoney(1250)).toBe("1,250.00");
  });

  it("classroom: símbolo recibido (sin moneda supuesta), vacío '—'", () => {
    expect(classroomMoney(1250, "S/")).toBe("S/ 1,250.00");
    expect(classroomMoney(1250)).toBe("1,250.00");
    expect(classroomMoney(1250, "")).toBe("1,250.00");
    expect(classroomMoney(10, "US$", 0)).toBe("US$ 10");
    expect(classroomMoney(null)).toBe("—");
    expect(classroomMoney(undefined)).toBe("—");
  });

  it("base: mismas salidas con sus opciones", () => {
    expect(formatMoney(1250, { symbol: "S/" })).toBe("S/ 1,250.00");
    expect(formatMoney(null, { symbol: "S/", empty: "—" })).toBe("—");
    expect(formatMoney("12.5", { symbol: "$" })).toBe("$ 12.50");
  });

  it("base: nunca pinta el código ISO ni 'NaN'; símbolo y decimales vienen de la API", () => {
    expect(formatMoney(99, { symbol: "US$" })).toBe("US$ 99.00");
    expect(formatMoney(99, { symbol: "US$" })).not.toMatch(/\b(USD|PEN)\b/);
    expect(formatMoney(99, { symbol: null })).toBe("99.00");
    expect(formatMoney(99, { symbol: "" })).toBe("99.00");
    expect(formatMoney(1250.5, { symbol: "¥", decimals: 0 })).toBe("¥ 1,251");
    expect(formatMoney("abc", { symbol: "S/" })).toBe("");
    expect(formatMoney(Number.NaN, { symbol: "S/", empty: "—" })).toBe("—");
    expect(formatMoney(undefined, { symbol: "S/" })).toBe("");
    expect(formatMoney(null, { symbol: "S/" })).toBe("S/ 0.00");
    // Monedas distintas se formatean por separado: nunca se suman.
    expect([formatMoney(10, { symbol: "S/" }), formatMoney(10, { symbol: "$" })]).toEqual(["S/ 10.00", "$ 10.00"]);
  });

  it("grid formatCurrency: símbolo de la columna o la fila, posición y vacío", () => {
    const row = { price: 1250.5, cur: "$", int: 10, none: null };
    const col = (extra: object) => ({ field: "price", type: "currency", ...extra }) as never;
    // Sin símbolo configurado no se supone una moneda.
    expect(formatCurrency(col({}), row as never)).toBe("1,250.50");
    expect(formatCurrency(col({ currency: { key: "cur" } }), row as never)).toBe("$ 1,250.50");
    expect(formatCurrency(col({ currency: { symbol: "€", position: "right" } }), row as never)).toBe("1,250.50 €");
    expect(formatCurrency(col({ field: "int", currency: { symbol: "S/" } }), row as never)).toBe("S/ 10");
    expect(formatCurrency(col({ field: "none", currency: { symbol: "S/" } }), row as never)).toBe("S/ ");
  });

  it("ProgramSummary: es-PE con símbolo del prop", () => {
    expect(formatMoney(1250, { symbol: "S/" })).toBe("S/ 1,250.00");
  });
});
