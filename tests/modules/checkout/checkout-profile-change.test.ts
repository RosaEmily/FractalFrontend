/* eslint-disable @typescript-eslint/no-explicit-any -- dobles de prueba */
// La compra usa la sesión vigente: si cambió de persona, no se envía.
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { h } from "vue";
import { createPinia, setActivePinia } from "pinia";
import ToastService from "primevue/toastservice";
import { fakeNetwork, flush, mount } from "../../auditoria3-helpers";
import { setSessionUser } from "@/shared/utils/session";

vi.mock("vue-router", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ query: { method: "9" } }),
}));
vi.mock("@/modules/checkout/layouts/main.vue", () => ({
  default: {
    setup:
      (_: unknown, { slots }: any) =>
      () =>
        h("div", slots.default?.()),
  },
}));
vi.mock("@/modules/checkout/components/StepLayout.vue", () => ({
  default: {
    setup:
      (_: unknown, { slots }: any) =>
      () =>
        h("div", slots.default?.()),
  },
}));
vi.mock("@/modules/checkout/components/PayMark.vue", () => ({
  default: { render: () => null },
}));
vi.mock("@/modules/checkout/components/QrCode.vue", () => ({
  default: { render: () => null },
}));
vi.mock("@/modules/landing/components/ui/LandingButton.vue", () => ({
  default: { render: () => h("button", { id: "pay" }) },
}));
vi.mock("@/shared/components", () => ({
  CaptchaFieldUi: { render: () => null },
  InputTextCore: { render: () => null },
  SkeletonCore: { render: () => null },
}));
vi.mock("@/shared/composables/useCaptcha", async () => {
  const { ref } = await import("vue");
  return {
    useCaptcha: () => ({
      enabled: ref(false),
      token: ref(""),
      filled: ref(false),
      answer: ref(""),
      image: ref(""),
      loading: ref(false),
      failed: ref(false),
      load: vi.fn(),
      payload: () => ({}),
    }),
  };
});

const calls = fakeNetwork(({ url }) => {
  if (url === "checkout/methods")
    return {
      data: [{ id: 9, name: "PayPal", type: "redirect", sort_order: 1 }],
    };
  if (url === "checkout/purchase") return { status: 429 };
  return { data: { valid: true, lines: [], problems: [], totals: null } };
});

const profile = (id: number) =>
  setSessionUser(
    "classroom",
    JSON.stringify({ id, roles: ["STUDENT"] }),
    new Date(Date.now() + 3_600_000),
  );

const reload = vi.fn();
let view: { root: HTMLElement; unmount: () => void };

const payAfter = async (change: () => void) => {
  profile(2);
  const pinia = createPinia();
  setActivePinia(pinia);
  const { useCartStore } =
    await import("@/modules/checkout/stores/useCartStore");
  useCartStore().replace(3);
  const { default: Pay } = await import("@/modules/checkout/pages/pay.vue");
  view = mount(Pay, {}, (app) => app.use(pinia).use(ToastService));
  await flush();
  change();
  view.root.querySelector<HTMLButtonElement>("#pay")!.click();
  await flush();
};

const purchases = () => calls.filter((c) => c.url === "checkout/purchase");

describe("pago con el perfil cambiado", () => {
  beforeAll(() => vi.stubEnv("BASE_URL", "/FractalFrontend/"));
  beforeEach(() => {
    calls.length = 0;
    reload.mockReset();
    vi.stubGlobal("location", {
      pathname: "/FractalFrontend/checkout/pagar",
      search: "?method=9",
      reload,
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    view?.unmount();
    vi.unstubAllGlobals();
  });

  it("recarga y no envía la compra si entró otra persona", async () => {
    await payAfter(() => profile(7));
    expect(reload).toHaveBeenCalledTimes(1);
    expect(purchases()).toEqual([]);
  });

  it("envía la compra si el perfil es el mismo", async () => {
    await payAfter(() => {});
    expect(reload).not.toHaveBeenCalled();
    expect(purchases()).toHaveLength(1);
  });
});
