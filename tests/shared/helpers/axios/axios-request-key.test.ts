import { describe, expect, it } from "vitest";
import { ApiRequest } from "@/shared/helpers/axios/base";

const key = (params: Record<string, unknown>) =>
  (ApiRequest.prototype as unknown as {
    requestKey: (m: string, u: string, c: unknown) => string;
  }).requestKey("GET", "/x", { params });

describe("requestKey", () => {
  it("distingue filtros anidados distintos", () => {
    expect(key({ filters: { status: { value: 1 } } })).not.toBe(
      key({ filters: { status: { value: 0 } } }),
    );
  });

  it("no depende del orden de las claves", () => {
    expect(key({ a: 1, b: { y: 1, x: 2 } })).toBe(key({ b: { x: 2, y: 1 }, a: 1 }));
  });
});
