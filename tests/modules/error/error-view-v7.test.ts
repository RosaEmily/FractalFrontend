import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";

vi.mock("vue-router", () => ({
  useRoute: () => ({ path: "/no-existe", fullPath: "/no-existe?token=secreto#x", query: { path: "Llama al 999 999 999" } }),
  useRouter: () => ({ push: vi.fn() }),
  RouterLink: { render: () => null },
}));
vi.mock("@/modules/landing/composables/useSiteContact", () => ({
  useSiteContact: () => ({ advisorHref: () => "" }),
}));

import ErrorPage from "@/modules/error/pages/v7/ErrorView.vue";
import { ERROR_CODES } from "@/modules/error/constants/codes";
import { ERROR_DETAIL } from "@/modules/error/constants/v7";

let unmount = () => {};
afterEach(() => unmount());

const render = (status: number) => {
  unmount();
  const root = document.createElement("div");
  const app = createApp(ErrorPage, { status });
  app.config.warnHandler = () => {};
  app.mount(root);
  unmount = () => {
    app.unmount();
    unmount = () => {};
  };
  return root;
};

describe("pantalla de error v7", () => {
  it("cada código tiene su texto y su escena", () => {
    for (const code of Object.keys(ERROR_CODES).map(Number)) {
      const root = render(code);
      expect(root.querySelector("h1")?.textContent).toBe(ERROR_CODES[code]!.title);
      expect(root.querySelector(".er-art svg > g")?.childElementCount).toBeGreaterThan(0);
      expect(root.textContent).toContain(ERROR_DETAIL[code]!.what);
    }
  });

  it("muestra la ruta real, no el texto del parámetro path", () => {
    const root = render(404);
    expect(root.querySelector(".er-path")?.textContent).toBe("/no-existe");
    expect(root.textContent).not.toContain("999 999 999");
  });
});
