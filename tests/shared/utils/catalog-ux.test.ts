import { describe, expect, it } from "vitest";
import {
  formatMoney,
  isDuplicateDate,
  nextSessionDate,
  nextSessionName,
  nextSessionNumber,
  splitEvenly,
} from "@/shared/utils/catalog-ux";

describe("pesos de evaluación", () => {
  it("reparte en partes iguales con suma exacta", () => {
    expect(splitEvenly(4)).toEqual([25, 25, 25, 25]);
    const three = splitEvenly(3);
    expect(three).toEqual([33.33, 33.33, 33.34]);
    expect(Math.round(three.reduce((a, b) => a + b, 0) * 100) / 100).toBe(100);
    expect(splitEvenly(0)).toEqual([]);
  });
});

describe("clases", () => {
  it("numera la siguiente sesión", () => {
    expect(nextSessionNumber([])).toBe(1);
    expect(nextSessionName(["Sesión 1", "Sesión 2", "Repaso"])).toBe(
      "Sesión 3",
    );
    expect(nextSessionNumber(["sesion 9", "Sesión 2"])).toBe(10);
  });

  it("propone una semana después de la última clase", () => {
    expect(nextSessionDate(["2026-03-02", "2026-03-09"], "2026-01-01")).toBe(
      "2026-03-16",
    );
    expect(nextSessionDate([], "2026-01-05")).toBe("2026-01-05");
  });

  it("detecta fechas duplicadas", () => {
    expect(isDuplicateDate("2026-03-02", ["2026-03-02 00:00:00"])).toBe(true);
    expect(isDuplicateDate("2026-03-03", ["2026-03-02"])).toBe(false);
    expect(isDuplicateDate(null, ["2026-03-02"])).toBe(false);
  });
});

describe("precio", () => {
  it("formatea con símbolo", () => {
    expect(formatMoney(1250, "S/")).toBe("S/ 1,250.00");
    expect(formatMoney(null, "S/")).toBe("");
  });
});
