import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatMoney,
  formatTime,
  formatTimeRange,
} from "@/modules/classroom/utils/format";

describe("classroom/utils/format", () => {
  it("formatTime recorta a HH:mm y cae a guion", () => {
    expect(formatTime("19:00:00")).toBe("19:00");
    expect(formatTime("07:05")).toBe("07:05");
    expect(formatTime(null)).toBe("—");
    expect(formatTime("")).toBe("—");
    expect(formatTime(undefined)).toBe("—");
  });

  it("formatTimeRange es vacío si falta un extremo", () => {
    expect(formatTimeRange("19:00:00", "21:00:00")).toBe("19:00–21:00");
    expect(formatTimeRange("19:00:00", null)).toBe("");
  });

  it("formatMoney conserva símbolo, decimales y guion", () => {
    expect(formatMoney(1250, "S/")).toBe("S/ 1,250.00");
    // Sin símbolo no se supone una moneda.
    expect(formatMoney(1250)).toBe("1,250.00");
    expect(formatMoney(1250, "US$", 0)).toBe("US$ 1,250");
    expect(formatMoney(null)).toBe("—");
  });

  it("formatDate no corre el día por zona horaria", () => {
    expect(formatDate("2026-09-01T00:00:00Z")).toBe("1 set");
    expect(formatDate("2026-09-01 19:00:00", true)).toBe("1 set 2026");
    expect(formatDate(null)).toBe("—");
  });
});
