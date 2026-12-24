// F-01: sentido inverso (del aula al panel) y perfil sin rol de la zona.
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeNetwork, type Reply } from "./auditoria3-helpers";

let reply: Reply = () => ({ status: 401 });
let count = 0;
const calls = fakeNetwork((call) => (++count > 6 ? { status: 401 } : reply(call)));
const student = { id: 2, email: "alumno@test.local", roles: [{ name: "STUDENT" }] };

const boot = async (path: string) => {
  vi.resetModules();
  window.history.replaceState({}, "", `/FractalFrontend${path}`);
  const session = await import("@/shared/utils/session");
  const redirect = vi.fn();
  session.setSessionExpiredHandler(redirect, () => true);
  const { default: router } = await import("@/router");
  return { session, router, redirect };
};

describe("guard: zona de destino", () => {
  beforeAll(() => vi.stubEnv("BASE_URL", "/FractalFrontend/"));
  beforeEach(() => {
    calls.length = 0;
    count = 0;
  });

  it("de `/aula` a `/admin` cada zona conserva su propio perfil", async () => {
    const { session, router, redirect } = await boot("/aula");
    session.setSessionUser("classroom", JSON.stringify(student), new Date(Date.now() + 3_600_000));
    reply = ({ zone }) => (zone === "classroom" ? { data: student } : { status: 401 });

    await router.push("/admin").catch(() => {});

    expect(calls.map((c) => c.zone)).toEqual(["admin"]);
    expect(session.hasSession("admin")).toBe(false);
    expect(session.hasSession("classroom")).toBe(true);
    expect(redirect).not.toHaveBeenCalled();
    expect(router.currentRoute.value.name).toBe("login");
    session.clearSession("classroom");
  }, 30_000);

  it("un perfil recuperado sin rol de la zona no repite la consulta en bucle", async () => {
    const { router } = await boot("/");
    reply = () => ({ data: { ...student, roles: [] } });

    await router.push({ name: "classroom-login" }).catch(() => {});

    expect(calls).toHaveLength(1);
    expect(router.currentRoute.value.name).toBe("classroom-login");
  }, 30_000);
});
