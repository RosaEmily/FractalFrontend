import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

vi.mock("@/shared/components", () => ({
  HeroCore: { render: () => null },
  InputTextCore: { render: () => h("input") },
}));
vi.mock("@/shared/stores/useToastStore", () => ({
  useToastStore: () => ({ showToastSuccess: vi.fn() }),
}));
const mocks = vi.hoisted(() => ({ setSessionMeetLink: vi.fn() }));
vi.mock("@/modules/classroom/services/teacher.service", () => ({
  default: { setSessionMeetLink: mocks.setSessionMeetLink },
}));
vi.mock("@/modules/classroom/components/ui", () => ({
  AulaCard: {
    setup:
      (_: unknown, { slots }: { slots: { default?: () => unknown } }) =>
      () =>
        h("div", slots.default?.() as never),
  },
  AulaSpinner: { render: () => null },
}));

import AulaMeetLink from "@/modules/classroom/components/aula-meet-link.vue";

let unmount = () => {};
afterEach(() => unmount());

const mount = (scope: "course" | "session") => {
  const session = ref({ id: 1, status: 0, meet_link: null, topic: "A" });
  const root = document.createElement("div");
  const app = createApp({
    render: () =>
      h(AulaMeetLink as never, {
        course: { id: 9, meet_link: null, meet_link_scope: scope },
        session: session.value,
      }),
  });
  app.directive("tooltip", {});
  app.mount(root);
  unmount = () => app.unmount();

  const add = async () => {
    [...root.querySelectorAll("button")]
      .find((b) => b.textContent?.trim() === "Agregar")!
      .click();
    await nextTick();
  };
  const changeClass = async () => {
    session.value = { ...session.value, id: 2, topic: "B" };
    await nextTick();
    await nextTick();
  };

  return { root, add, changeClass };
};

describe("enlace de videollamada", () => {
  it("uno por clase: cierra la edición al cambiar de clase", async () => {
    const { root, add, changeClass } = mount("session");

    await add();
    expect(root.querySelector("input")).not.toBeNull();

    await changeClass();
    expect(root.querySelector("input")).toBeNull();
  });

  it("todo el curso: conserva la edición al cambiar de clase", async () => {
    const { root, add, changeClass } = mount("course");

    await add();
    await changeClass();

    expect(root.querySelector("input")).not.toBeNull();
  });

  it("un guardado tardío no cierra la edición de otra clase", async () => {
    let respond!: (data: unknown) => void;
    mocks.setSessionMeetLink.mockReturnValue(new Promise((resolve) => (respond = resolve)));
    const { root, add, changeClass } = mount("session");

    await add();
    root.querySelector<HTMLButtonElement>('button[aria-label="Guardar"]')!.click();
    await changeClass();
    await add();
    respond({ session: null });
    await new Promise((resolve) => setTimeout(resolve));

    expect(mocks.setSessionMeetLink).toHaveBeenCalledWith(1, null);
    expect(root.querySelector("input")).not.toBeNull();
  });
});
