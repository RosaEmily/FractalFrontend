/* eslint-disable @typescript-eslint/no-explicit-any -- dobles de prueba */
// F-03: 401 / 429 en `checkout/purchase` no son un pago rechazado.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";
import { createPinia, setActivePinia } from "pinia";
import ToastService from "primevue/toastservice";
import { fakeNetwork, flush, mount } from "./auditoria3-helpers";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("vue-router", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
  useRoute: () => ({ query: { method: "9" } }),
}));
vi.mock("@/modules/checkout/layouts/main.vue", () => ({ default: { setup: (_: unknown, { slots }: any) => () => h("div", slots.default?.()) } }));
vi.mock("@/modules/checkout/components/StepLayout.vue", () => ({ default: { setup: (_: unknown, { slots }: any) => () => h("div", slots.default?.()) } }));
vi.mock("@/modules/checkout/components/PayMark.vue", () => ({ default: { render: () => null } }));
vi.mock("@/modules/checkout/components/QrCode.vue", () => ({ default: { render: () => null } }));
vi.mock("@/modules/landing/components/ui/LandingButton.vue", () => ({ default: { render: () => h("button", { id: "pay" }) } }));
vi.mock("@/shared/components", () => ({
  CaptchaFieldUi: { render: () => null },
  InputTextCore: { render: () => null },
  SkeletonCore: { render: () => null },
}));
vi.mock("@/shared/composables/useCaptcha", async () => {
  const { ref } = await import("vue");
  return {
    useCaptcha: () => ({
      enabled: ref(false), token: ref(""), filled: ref(false), answer: ref(""),
      image: ref(""), loading: ref(false), failed: ref(false), load: vi.fn(), payload: () => ({}),
    }),
  };
});

const toast = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("@/shared/stores/useToastStore", () => ({ useToastStore: () => ({ showToastError: toast.error }) }));

let purchaseStatus = 401;
const calls = fakeNetwork(({ url }) => {
  if (url === "checkout/methods") return { data: [{ id: 9, name: "PayPal", type: "redirect", sort_order: 1 }] };
  if (url === "checkout/purchase") return { status: purchaseStatus };
  return { data: { valid: true, lines: [], problems: [], totals: null } };
});

let view: { root: HTMLElement; unmount: () => void };

const pay = async (withProfileCookie: boolean) => {
  const session = await import("@/shared/utils/session");
  session.clearSession("classroom");
  if (withProfileCookie) {
    session.setSessionUser("classroom", JSON.stringify({ id: 2, roles: ["STUDENT"] }), new Date(Date.now() + 3_600_000));
  }
  session.setSessionExpiredHandler(vi.fn(), () => true);
  const pinia = createPinia();
  setActivePinia(pinia);
  const { useCartStore } = await import("@/modules/checkout/stores/useCartStore");
  useCartStore().replace(3);
  const { default: Pay } = await import("@/modules/checkout/pages/pay.vue");
  view = mount(Pay, {}, (app) => app.use(pinia).use(ToastService));
  await flush();
  view.root.querySelector<HTMLButtonElement>("#pay")!.click();
  await flush();
  expect(calls.some((c) => c.url === "checkout/purchase")).toBe(true);
};

const rejected = () => mocks.replace.mock.calls.filter(([to]) => to?.name === "checkout-rejected");

describe("F-03: fallos HTTP al pagar", () => {
  beforeAll(() => vi.stubEnv("BASE_URL", "/FractalFrontend/"));
  beforeEach(() => {
    calls.length = 0;
    mocks.replace.mockReset();
    toast.error.mockReset();
    sessionStorage.clear();
    window.history.replaceState({}, "", "/FractalFrontend/checkout/pagar?method=9");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => view?.unmount());

  it("401 (sesión vencida) no navega a «Pago no completado»", async () => {
    purchaseStatus = 401;
    await pay(false);
    expect(rejected()).toEqual([]);
  });

  it("429 (límite de peticiones) no navega a «Pago no completado»", async () => {
    purchaseStatus = 429;
    await pay(true);
    expect(rejected()).toEqual([]);
    expect(mocks.push).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
  });
});
