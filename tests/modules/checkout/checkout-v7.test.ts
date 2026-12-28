// Compra v7: fallos al pagar y constancia con o sin los datos nuevos de la API.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { fakeNetwork, flush, mount } from "../../auditoria3-helpers";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), query: {} as Record<string, string> }));
vi.mock("vue-router", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
  useRoute: () => ({ query: mocks.query }),
  RouterLink: { render: () => null },
}));
vi.mock("@/modules/checkout/components/v7/CheckoutShell.vue", async () => {
  const { defineComponent, h } = await import("vue");
  const { useNotice } = await import("@/modules/checkout/composables/v7/useNotice");
  return {
    default: defineComponent({
      setup: (_, { slots }) => {
        const { notice } = useNotice();
        return () => h("div", [slots.intro?.({ loggedIn: true }), slots.default?.(), h("output", notice.value)]);
      },
    }),
  };
});
vi.mock("@/modules/landing/composables/useSiteContact", () => ({ useSiteContact: () => ({ advisorHref: () => "#" }) }));
vi.mock("@/modules/checkout/components/v7/CaptchaBox.vue", () => ({ default: { render: () => null } }));
vi.mock("@/shared/composables/useCaptcha", async () => {
  const { ref } = await import("vue");
  return {
    useCaptcha: () => ({
      enabled: ref(false), token: ref(""), filled: ref(true), answer: ref(""),
      image: ref(""), loading: ref(false), failed: ref(false), load: vi.fn(), payload: () => ({}),
    }),
  };
});

let purchase: { status?: number; code?: string; message?: string } = {};
let enrollment: Record<string, unknown> = {};
const calls = fakeNetwork(({ url }) => {
  if (url === "checkout/methods") return { data: [{ id: 9, name: "Niubiz", type: "redirect", sort_order: 1 }] };
  if (url === "checkout/purchase") return { status: purchase.status };
  if (url.startsWith("classroom/me/enrollments/")) return { data: enrollment };
  return { data: { valid: true, lines: [], problems: [], totals: null } };
});

/* `fakeNetwork` no manda código ni mensaje en los errores: se añaden aquí. */
const withErrorBody = async () => {
  const axios = (await import("axios")).default;
  const adapter = axios.defaults.adapter as (config: unknown) => Promise<unknown>;
  axios.defaults.adapter = async (config) => {
    try {
      return (await adapter(config)) as never;
    } catch (error) {
      const failure = error as { response: { data: unknown } };
      failure.response.data = { success: false, error: { code: purchase.code, message: purchase.message } };
      throw failure;
    }
  };
};

let view: { root: HTMLElement; unmount: () => void };

const pay = async () => {
  const session = await import("@/shared/utils/session");
  session.setSessionUser("classroom", JSON.stringify({ id: 2, roles: ["STUDENT"] }), new Date(Date.now() + 3_600_000));
  const pinia = createPinia();
  setActivePinia(pinia);
  const { useCartStore } = await import("@/modules/checkout/stores/useCartStore");
  useCartStore().replace(3);
  mocks.query = { method: "9" };
  const { default: Page } = await import("@/modules/checkout/pages/v7/PayPage.vue");
  view = mount(Page, {}, (app) => app.use(pinia));
  await flush();
  view.root.querySelector<HTMLButtonElement>("#pay")!.click();
  await flush();
  expect(calls.some((c) => c.url === "checkout/purchase")).toBe(true);
  return view.root;
};

const text = (root: HTMLElement) => root.textContent ?? "";

describe("compra v7", () => {
  beforeAll(async () => {
    vi.stubEnv("BASE_URL", "/FractalFrontend/");
    await withErrorBody();
  });
  beforeEach(() => {
    calls.length = 0;
    mocks.replace.mockReset();
    mocks.push.mockReset();
    sessionStorage.clear();
    window.history.replaceState({}, "", "/FractalFrontend/checkout/pagar?method=9");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => view?.unmount());

  it("pagos deshabilitados (503): muestra el mensaje de la API, no «no pudimos confirmar»", async () => {
    purchase = { status: 503, code: "EXTERNAL_SERVICE_ERROR", message: "Los pagos en línea aún no están habilitados." };
    const root = await pay();
    expect(text(root)).toContain("Los pagos en línea aún no están habilitados.");
    expect(text(root)).not.toContain("No pudimos confirmar");
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("alumno sin ficha: muestra el mensaje de la API y no va a rechazado", async () => {
    purchase = { status: 404, code: "NOT_FOUND", message: "Necesitamos tu número de documento para matricularte." };
    const root = await pay();
    expect(text(root)).toContain("Necesitamos tu número de documento");
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("5xx: queda sin confirmar, sin declarar rechazo ni vaciar el carrito", async () => {
    purchase = { status: 500 };
    const root = await pay();
    expect(text(root)).toContain("Cobro sin confirmar");
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(sessionStorage.getItem("fractal.cart")).toContain("3");
  });

  const success = async (extra: Record<string, unknown>) => {
    enrollment = {
      enrollment_id: 7,
      items: [],
      summary: { courses: 1, completed: 0, offers: [{ offer_id: 3, name: "Revit", prefix: null, count: 1 }] },
      ...extra,
    };
    mocks.query = { enrollment: "7" };
    const { default: Page } = await import("@/modules/checkout/pages/v7/SuccessPage.vue");
    view = mount(Page, {}, (app) => app.use(createPinia()));
    await flush();
    return text(view.root);
  };

  it("constancia con pago, líneas e IGV", async () => {
    const page = await success({
      payment: { operation_number: "SIM-1", method_name: "Yape", paid_at: "2026-12-28T15:00:00Z", total: 118, currency: "PEN" },
      lines: [{ name: "Revit avanzado", type: "course", price: 118, image_url: null }],
      totals: { total: 118, base: 100, igv: 18, igv_rate: 0.18, currency: "PEN" },
    });
    for (const expected of ["SIM-1", "Yape", "Revit avanzado", "S/ 118.00", "S/ 100.00", "IGV (18%)"]) {
      expect(page).toContain(expected);
    }
  });

  it("constancia sin esos datos: programas de la matrícula, sin cifras inventadas", async () => {
    const page = await success({ payment: null });
    expect(page).toContain("#7");
    expect(page).toContain("Revit");
    expect(page).not.toMatch(/IGV|Total cobrado|Método|S\//);
  });
});
