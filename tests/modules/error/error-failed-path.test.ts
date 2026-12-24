import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";

vi.mock("vue-router", () => ({
  useRoute: () => ({
    fullPath: "/no-existe",
    query: { path: "Llama al 999 999 999" },
  }),
  useRouter: () => ({ push: vi.fn() }),
  RouterLink: { render: () => null },
}));
vi.mock("@/modules/landing/composables/useSiteContact", () => ({
  useSiteContact: () => ({ advisorHref: () => "" }),
}));
vi.mock("@/modules/landing/components/ui/LandingButton.vue", () => ({
  default: { render: () => null },
}));

import ErrorPage from "@/modules/error/pages/index.vue";

let unmount = () => {};
afterEach(() => unmount());

describe("pantalla 404", () => {
  it("muestra la ruta real, no el texto del parámetro path", () => {
    const root = document.createElement("div");
    const app = createApp(ErrorPage, { status: 404 });
    app.config.warnHandler = () => {};
    app.mount(root);
    unmount = () => app.unmount();

    expect(root.textContent).toContain("/no-existe");
    expect(root.textContent).not.toContain("999 999 999");
  });
});
