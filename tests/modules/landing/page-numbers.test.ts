import { describe, expect, it } from "vitest";
import { pageNumbers } from "@/modules/landing/components/v7/page/page-numbers";

describe("pageNumbers", () => {
  it.each([
    [1, 0, []],
    [1, 1, [1]],
    [1, 2, [1, 2]],
    [1, 9, [1, 2, null, 9]],
    [5, 9, [1, null, 4, 5, 6, null, 9]],
  ])("página %i de %i", (page, total, expected) => {
    expect(pageNumbers(page, total)).toEqual(expected);
  });
});
