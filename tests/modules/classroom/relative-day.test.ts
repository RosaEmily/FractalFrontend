import { describe, expect, it } from "vitest";

import { relativeDay } from "@/modules/classroom/utils/format";

describe("relativeDay", () => {
  const today = "2026-12-19";

  it("nombra hoy y ayer", () => {
    expect(relativeDay("2026-12-19 10:00:00", today)).toBe("Hoy");
    expect(relativeDay("2026-12-18", today)).toBe("Ayer");
  });

  it("cuenta días hasta un mes y luego muestra la fecha", () => {
    expect(relativeDay("2026-12-06", today)).toBe("Hace 13 días");
    expect(relativeDay("2026-10-01", today)).toBe("1 oct 2026");
  });

  it("no inventa un valor sin fecha", () => {
    expect(relativeDay(null, today)).toBe("—");
  });
});
