import { describe, expect, it } from "vitest";
import { bodyFingerprint } from "@/shared/utils/body-fingerprint";

describe("bodyFingerprint", () => {
  it("es igual para el mismo contenido y distinta si cambia", () => {
    expect(bodyFingerprint({ a: 1 })).toBe(bodyFingerprint({ a: 1 }));
    expect(bodyFingerprint({ a: 1 })).not.toBe(bodyFingerprint({ a: 2 }));
  });

  it("acepta vacío", () => {
    expect(bodyFingerprint(undefined)).toBe("");
    expect(bodyFingerprint(null)).toBe("");
  });

  it("distingue FormData por campos y por archivo", () => {
    const a = new FormData();
    a.append("name", "x");
    a.append("file", new File(["abc"], "a.png"));
    const b = new FormData();
    b.append("name", "x");
    b.append("file", new File(["abcd"], "a.png"));

    expect(bodyFingerprint(a)).toBe(bodyFingerprint(a));
    expect(bodyFingerprint(a)).not.toBe(bodyFingerprint(b));
  });
});
