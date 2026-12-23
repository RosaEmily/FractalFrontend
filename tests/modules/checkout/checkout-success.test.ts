import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  replace: vi.fn(),
  query: {} as Record<string, string>,
}));

vi.mock("@/shared/helpers/axios/api-fractal", () => ({
  default: { get: mocks.get, post: vi.fn() },
}));
vi.mock("vue-router", () => ({
  useRouter: () => ({ push: vi.fn(), replace: mocks.replace }),
  useRoute: () => ({ query: mocks.query }),
}));
vi.mock("@/modules/landing/composables/useSiteContact", () => ({
  useSiteContact: () => ({ advisorHref: () => "#" }),
}));
vi.mock("@/modules/checkout/layouts/main.vue", () => ({
  default: {
    setup: (_: unknown, { slots }: { slots: { default?: () => unknown } }) =>
      () =>
        h("div", slots.default?.() as never),
  },
}));
vi.mock("@/modules/landing/components/ui/LandingButton.vue", () => ({
  default: { render: () => h("button") },
}));
vi.mock("@/shared/components", () => ({ HeroCore: { render: () => null } }));

import SuccessPage from "@/modules/checkout/pages/success.vue";

const flush = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  await nextTick();
};

let unmount = () => {};
function open(query: Record<string, string>) {
  mocks.query = query;
  const root = document.createElement("div");
  const app = createApp(SuccessPage);
  app.mount(root);
  unmount = () => app.unmount();
  return root;
}

const paid = {
  success: true,
  data: {
    enrollment_id: 7,
    items: [],
    summary: { courses: 0, completed: 0, offers: [] },
  },
};

beforeEach(() => {
  mocks.get.mockReset();
  mocks.replace.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => unmount());

describe("confirmación de compra", () => {
  it("muestra el pago solo después de que la API devuelve la matrícula", async () => {
    mocks.get.mockResolvedValue(paid);
    const root = open({ enrollment: "7" });

    expect(root.textContent).not.toContain("Pago confirmado");
    await flush();

    expect(mocks.get.mock.calls[0][0]).toBe("classroom/me/enrollments/7");
    expect(root.textContent).toContain("Pago confirmado");
  });

  it("no afirma el pago de una matrícula que la API no reconoce", async () => {
    mocks.get.mockRejectedValue(new Error("404"));
    const root = open({ enrollment: "999" });
    await flush();

    expect(root.textContent).not.toContain("Pago confirmado");
    expect(root.textContent).toContain("No pudimos verificar tu matrícula");
  });

  it.each([{}, { enrollment: "abc" }, { enrollment: "7/../8" }])(
    "vuelve al carrito sin consultar la API con %o",
    async (query) => {
      const root = open(query as Record<string, string>);
      await flush();

      expect(mocks.replace).toHaveBeenCalledWith({ name: "checkout-cart" });
      expect(mocks.get).not.toHaveBeenCalled();
      expect(root.textContent).not.toContain("Pago confirmado");
    },
  );
});
