import { describe, expect, it } from "vitest";
import dayjs from "dayjs";
import {
  formatMoney,
  isApprovedScore,
  isDuplicateDate,
  nextSessionDate,
  nextSessionName,
  nextSessionNumber,
  offerPhase,
  remainingWeight,
  splitEvenly,
  sumWeights,
} from "@/shared/utils/catalog-ux";

describe("pesos de evaluación", () => {
  it("suma sin errores de coma flotante", () => {
    expect(sumWeights([0.1, 0.2, "30", null])).toBe(30.3);
  });

  it("calcula el restante y nunca es negativo", () => {
    expect(remainingWeight(60)).toBe(40);
    expect(remainingWeight(130)).toBe(0);
  });

  it("reparte en partes iguales con suma exacta", () => {
    expect(splitEvenly(4)).toEqual([25, 25, 25, 25]);
    const three = splitEvenly(3);
    expect(three).toEqual([33.33, 33.33, 33.34]);
    expect(sumWeights(three)).toBe(100);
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

describe("nota final", () => {
  it("deriva aprobado del umbral", () => {
    expect(isApprovedScore(13)).toBe(true);
    expect(isApprovedScore(12.99)).toBe(false);
    expect(isApprovedScore(null)).toBe(false);
    expect(isApprovedScore(10, 10)).toBe(true);
  });
});

describe("precio", () => {
  it("formatea con símbolo", () => {
    expect(formatMoney(1250, "S/")).toBe("S/ 1,250.00");
    expect(formatMoney(null, "S/")).toBe("");
  });
});

describe("estado del programa", () => {
  const today = dayjs("2026-04-15");
  const base = {
    enrollmentStartDate: "2026-03-01",
    enrollmentEndDate: "2026-03-20",
    courseStarts: ["2026-04-01"],
    courseEnds: ["2026-06-30"],
  };

  it("clasifica según las fechas", () => {
    expect(offerPhase(base, today)).toBe("running");
    expect(offerPhase({ ...base, courseEnds: ["2026-04-10"] }, today)).toBe(
      "finished",
    );
    expect(offerPhase({ ...base, courseStarts: ["2026-05-01"] }, today)).toBe(
      "closed",
    );
    expect(
      offerPhase(
        {
          ...base,
          courseStarts: ["2026-05-01"],
          enrollmentEndDate: "2026-04-30",
        },
        today,
      ),
    ).toBe("open");
    expect(
      offerPhase(
        { ...base, enrollmentStartDate: "2026-04-20", courseStarts: [] },
        today,
      ),
    ).toBe("upcoming");
  });
});
