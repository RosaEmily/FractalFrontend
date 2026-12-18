import { describe, expect, it } from "vitest";
import { todayLima } from "../src/shared/utils/lima-date";

describe("todayLima", () => {
  it("de noche en Lima sigue siendo el mismo día aunque UTC ya cambió", () => {
    // 2026-12-07 02:00 UTC = 2026-12-06 21:00 Lima
    expect(todayLima(new Date("2026-12-07T02:00:00Z"))).toBe("2026-12-06");
  });

  it("de día coincide con UTC", () => {
    expect(todayLima(new Date("2026-12-06T15:00:00Z"))).toBe("2026-12-06");
  });

  it("justo a las 05:00 UTC empieza el día en Lima", () => {
    expect(todayLima(new Date("2026-12-06T04:59:59Z"))).toBe("2026-12-05");
    expect(todayLima(new Date("2026-12-06T05:00:00Z"))).toBe("2026-12-06");
  });
});
