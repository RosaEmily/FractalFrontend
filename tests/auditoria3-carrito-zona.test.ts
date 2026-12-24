// F-02 (zona del checkout desde la web pública) y F-13 (carrito con sesión de docente).
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { fakeNetwork, flush, mount } from "./auditoria3-helpers";

vi.mock("@/modules/checkout/layouts/main.vue", async () => {
  const { defineComponent, h } = await import("vue");
  return {
    default: defineComponent({
      props: { primary: { type: String, default: "" } },
      setup: (props, { slots }) => () => h("div", [slots.default?.(), h("output", props.primary)]),
    }),
  };
});
vi.mock("vue-router", () => ({ useRouter: () => ({ push: vi.fn() }), RouterLink: {} }));
vi.mock("@/modules/landing/composables/useSiteContact", () => ({ useSiteContact: () => ({ advisorHref: () => "" }) }));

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

describe("carrito sin cuenta de alumno", () => {
  beforeEach(() => {
    status = 200;
    sessionStorage.clear();
  });

  const render = async (roles: string[]) => {
    await login(roles);
    sessionStorage.setItem("fractal.cart", JSON.stringify({ ids: [3], savedAt: Date.now() }));
    const PrimeVue = (await import("primevue/config")).default;
    const Cart = (await import("@/modules/checkout/pages/cart.vue")).default;
    const view = mount(Cart, {}, (app) => app.use(createPinia()).use(PrimeVue));
    await flush();
    return view;
  };

  it.each(["TEACHER", "COORDINATOR"])("%s ve el aviso y no el botón de pago", async (role) => {
    const { root, unmount } = await render([role]);

    expect(root.textContent).toContain("Para inscribirte necesitas una cuenta de alumno");
    expect(root.querySelector("output")?.textContent).toBe("");
    unmount();
  });

  it("un alumno no ve el aviso", async () => {
    const { root, unmount } = await render(["STUDENT"]);

    expect(root.textContent).not.toContain("Para inscribirte necesitas");
    expect(root.querySelector("output")?.textContent).toBe("Proceder al pago");
    unmount();
  });
});
