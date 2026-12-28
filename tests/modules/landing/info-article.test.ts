import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";

vi.mock("@/modules/landing/components/v7/info/InfoArt.vue", () => ({ default: { render: () => null } }));

import InfoArticle from "@/modules/landing/components/v7/info/InfoArticle.vue";

let unmount = () => {};
afterEach(() => unmount());

describe("artículo informativo", () => {
  it("sin revelado no oculta el contenido ni pone la barra de lectura", async () => {
    const root = document.createElement("div");
    const app = createApp(InfoArticle, { title: "Becas", html: "<p>Entrada</p><h2>Uno</h2><p>Texto</p>", reveal: false });
    app.mount(root);
    unmount = () => app.unmount();
    await nextTick();

    expect(root.querySelector("h1")?.textContent).toBe("Becas.");
    expect(root.querySelectorAll(".nf-band")).toHaveLength(2);
    expect(root.querySelector(".nf-r, .nf-read")).toBeNull();
  });
});
