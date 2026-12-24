// F-02 (zona del checkout desde la web pública) y F-13 (carrito con sesión de docente).
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { fakeNetwork, flush } from "./auditoria3-helpers";

let status = 200;
const calls = fakeNetwork(() => ({ status, data: { valid: true, lines: [], problems: [], totals: null } }));

const login = async (roles: string[]) => {
  const { setSessionUser } = await import("@/shared/utils/session");
  setSessionUser("classroom", JSON.stringify({ id: 2, roles }), new Date(Date.now() + 3_600_000));
};

describe("carrito desde una página pública", () => {
  beforeAll(() => vi.stubEnv("BASE_URL", "/FractalFrontend/"));
  beforeEach(() => {
    calls.length = 0;
    status = 200;
    sessionStorage.clear();
    setActivePinia(createPinia());
    window.history.replaceState({}, "", "/FractalFrontend/programs");
  });

  it("F-02: valida el carrito del alumno en la zona del aula", async () => {
    await login(["STUDENT"]);
    const { useCartStore } = await import("@/modules/checkout/stores/useCartStore");

    useCartStore().add(3);
    await flush();

    expect(calls.map((c) => [c.url, c.zone])).toEqual([["checkout/validate", "classroom"]]);
  });

  it("F-13: un docente (sin rol STUDENT) usa la vista previa, no `validate`", async () => {
    await login(["TEACHER"]);
    const { useCartStore } = await import("@/modules/checkout/stores/useCartStore");

    useCartStore().add(3);
    await flush();

    expect(calls.map((c) => c.url)).toEqual(["checkout/preview"]);
  });

  it("F-02: un 401 en una página pública limpia la sesión del aula sin redirigir", async () => {
    await login(["STUDENT"]);
    const session = await import("@/shared/utils/session");
    const redirect = vi.fn();
    session.setSessionExpiredHandler(redirect, () => false);
    vi.spyOn(console, "error").mockImplementation(() => {});
    status = 401;
    const { useCartStore } = await import("@/modules/checkout/stores/useCartStore");

    useCartStore().add(3);
    await flush();

    expect(redirect).not.toHaveBeenCalled();
    expect(session.hasSession("classroom")).toBe(false);
    expect(useCartStore().ids).toEqual([]);
  });
});
