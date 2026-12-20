import { describe, expect, it } from "vitest";
import { initialsFromParts, initialsOf } from "@/shared/utils/initials";
import { isUncertainFailure } from "@/shared/utils/uncertain-failure";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";

describe("initials", () => {
  it("toma las dos primeras palabras en mayúscula", () => {
    expect(initialsOf("ana maría pérez")).toBe("AM");
    expect(initialsOf("  Luis  ")).toBe("L");
  });

  it("tolera vacíos", () => {
    expect(initialsOf("")).toBe("");
    expect(initialsOf(null)).toBe("");
    expect(initialsFromParts(undefined, "Pérez")).toBe("P");
    expect(initialsFromParts("Ana", "Pérez")).toBe("AP");
  });
});

describe("useLatestRequest", () => {
  it("solo la última petición queda vigente", () => {
    const latest = useLatestRequest();
    const first = latest.begin();
    const second = latest.begin();
    expect(first()).toBe(false);
    expect(second()).toBe(true);
  });

  it("cancel invalida lo que esté en vuelo", () => {
    const latest = useLatestRequest();
    const current = latest.begin();
    latest.cancel();
    expect(current()).toBe(false);
  });
});

describe("isUncertainFailure", () => {
  const err = (code: string, httpCode?: number) => ({ code, message: "", httpCode });

  it("red caída, timeout, 5xx y desconocido son inciertos", () => {
    expect(isUncertainFailure(null)).toBe(true);
    expect(isUncertainFailure(err("NETWORK_ERROR", 0))).toBe(true);
    expect(isUncertainFailure(err("UNKNOWN_ERROR"))).toBe(true);
    expect(isUncertainFailure(err("SERVER", 503))).toBe(true);
  });

  it("un 4xx o una cancelación no lo son", () => {
    expect(isUncertainFailure(err("VALIDATION_ERROR", 422))).toBe(false);
    expect(isUncertainFailure(err("REQUEST_CANCELLED"))).toBe(false);
  });
});
