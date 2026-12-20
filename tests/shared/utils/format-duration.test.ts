import { describe, expect, it } from "vitest";
import { formatDuration } from "@/shared/utils/format";

describe("formatDuration", () => {
  it.each([
    [0, "0 s"],
    [45, "45 s"],
    [60, "1 min"],
    [85, "1 min 25 s"],
    [3600, "1 h"],
    [7500, "2 h 5 min"],
    [86400, "1 día"],
    [97200, "1 día 3 h"],
    [172800, "2 días"],
    [-5, "0 s"],
  ])("%i s -> %s", (input, expected) => {
    expect(formatDuration(input)).toBe(expected);
  });
});
