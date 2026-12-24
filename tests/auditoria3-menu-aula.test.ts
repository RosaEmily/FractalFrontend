// F-10: el menú de usuario del aula debe operarse con teclado.
import { describe, expect, it, vi } from "vitest";
import { mount, flush } from "./auditoria3-helpers";

vi.mock("vue-router", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/shared/components", () => ({ HeroCore: { render: () => null }, ModalConfirmationUi: { render: () => null } }));
vi.mock("@/modules/admin/services/auth.service", () => ({ default: {} }));
vi.mock("@/modules/classroom/components/ui", () => ({ AulaAvatar: { render: () => null } }));

describe("F-10: menú de usuario del aula", () => {
  it("el disparador y las opciones son botones", async () => {
    const { default: Menu } = await import("@/modules/classroom/components/layout/classroom-user-menu.vue");
    const { root, unmount } = mount(Menu);

    const trigger = root.querySelector("button");
    expect(trigger, "disparador enfocable").not.toBeNull();
    expect(trigger!.getAttribute("aria-expanded")).toBe("false");
    trigger!.click();
    await flush();
    const labels = [...root.querySelectorAll("button, [role=menuitem][tabindex]")].map((el) => el.textContent!.trim());
    expect(labels).toEqual(expect.arrayContaining(["Mi cuenta", "Cerrar sesión"]));
    expect(trigger!.getAttribute("aria-expanded")).toBe("true");

    trigger!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flush();
    expect(trigger!.getAttribute("aria-expanded")).toBe("false");
    unmount();
  });

  it("se cierra al sacar el foco con el tabulador", async () => {
    const { default: Menu } = await import("@/modules/classroom/components/layout/classroom-user-menu.vue");
    const { root, unmount } = mount(Menu);
    const outside = document.body.appendChild(document.createElement("button"));

    const trigger = root.querySelector("button")!;
    trigger.focus();
    trigger.click();
    await flush();

    // Dentro del menú sigue abierto.
    [...root.querySelectorAll("button")].find((b) => b.textContent!.includes("Mi cuenta"))!.focus();
    await flush();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    outside.focus();
    await flush();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    outside.remove();
    unmount();
  });
});
