/* eslint-disable @typescript-eslint/no-explicit-any -- dobles de prueba */
// Al terminar la sesión del panel no queda estado suyo en el navegador.
import { describe, expect, it, vi } from "vitest";
import { createApp, h } from "vue";
import { createPinia } from "pinia";
import {
  clearSession,
  hasSession,
  setSessionUser,
} from "@/shared/utils/session";

const me = vi.hoisted(() => vi.fn());

vi.mock("@/modules/admin/services/auth.service", () => ({
  default: { me, logout: vi.fn() },
}));
vi.mock("@/shared/utils/request", () => ({
  safeRequest: async (action: () => Promise<unknown>) => ({
    data: await action(),
    error: null,
  }),
}));
vi.mock("vue-router", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ fullPath: "/admin" }),
  RouterLink: { render: () => null },
}));
vi.mock("@/shared/components", () => ({
  AvatarCore: { render: () => null },
  HeroCore: { render: () => null },
  ImageCore: { render: () => null },
  ModalConfirmationUi: { render: () => null },
}));
vi.mock("@/modules/components/structure/index.vue", () => ({
  default: { render: () => h("div") },
}));
vi.mock("@/modules/admin/components/NavVertical/index.vue", () => ({
  default: { render: () => null },
}));

describe("clearSession del panel", () => {
  const seed = () => {
    sessionStorage.setItem("dt-fractal:users", "{}");
    sessionStorage.setItem("dt-fractal:offers", "{}");
    sessionStorage.setItem("otra-clave", "1");
  };

  it("borra el estado guardado de los listados y nada más", () => {
    sessionStorage.clear();
    seed();
    clearSession("admin");
    expect(Object.keys(sessionStorage)).toEqual(["otra-clave"]);
  });

  it("cerrar el aula no toca los listados del panel", () => {
    sessionStorage.clear();
    seed();
    clearSession("classroom");
    expect(sessionStorage.getItem("dt-fractal:users")).toBe("{}");
  });

  it("no reescribe el perfil si la sesión terminó mientras llegaba auth/me", async () => {
    let answer!: (value: unknown) => void;
    me.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    setSessionUser(
      "admin",
      JSON.stringify({ id: 1, roles: ["ADMIN"] }),
      new Date(Date.now() + 3_600_000),
    );
    const { default: Layout } =
      await import("@/modules/admin/layouts/main.vue");
    const app = createApp(Layout as any);
    app.use(createPinia());
    app.component("RouterLink", { render: () => null });
    app.component("RouterView", { render: () => null });
    app.mount(document.createElement("div"));
    expect(me).toHaveBeenCalled();

    clearSession("admin");
    answer({
      id: 1,
      first_name: "Ana",
      last_name: "R",
      roles: [{ name: "ADMIN" }],
      permissions: ["*"],
    });
    await new Promise((resolve) => setTimeout(resolve));

    expect(hasSession("admin")).toBe(false);
    app.unmount();
  });
});
