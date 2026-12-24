// F-01: el guard pregunta `auth/me` con la zona de la página de destino.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { fakeNetwork } from "./auditoria3-helpers";

let meCount = 0;
const admin = { id: 1, email: "admin@test.local", roles: [{ name: "ADMIN" }], permissions: [] };
const calls = fakeNetwork(({ url, zone }) => {
  if (!url.includes("auth/me")) return { status: 404 };
  // Tope para que el bucle de redirección no quede infinito dentro del test.
  if (++meCount > 6) return { status: 401 };
  // Solo existe sesión de PANEL.
  return zone === "admin" ? { data: admin } : { status: 401 };
});

describe("F-01: zona enviada durante la navegación", () => {
  beforeAll(() => {
    vi.stubEnv("BASE_URL", "/FractalFrontend/");
    window.history.replaceState({}, "", "/FractalFrontend/");
  });

  it("al ir de la web al login del aula consulta una sola vez y en la zona del aula", async () => {
    const { setSessionUser } = await import("@/shared/utils/session");
    setSessionUser("admin", JSON.stringify(admin), new Date(Date.now() + 3_600_000));
    const { default: router } = await import("@/router");

    await router.push({ name: "classroom-login" }).catch(() => {});

    expect(calls.map((c) => c.zone)).toEqual(["classroom"]);
    expect(router.currentRoute.value.name).toBe("classroom-login");
  }, 30_000);
});
