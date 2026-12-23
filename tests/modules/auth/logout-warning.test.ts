import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, type Component } from "vue";

const mocks = vi.hoisted(() => ({ logout: vi.fn(), showWarning: vi.fn() }));

vi.mock("@/modules/admin/services/auth.service", () => ({
  default: { logout: mocks.logout, me: vi.fn() },
}));
vi.mock("@/shared/stores/useAlertStore", () => ({
  useAlertStore: () => ({ showWarning: mocks.showWarning }),
}));
vi.mock("vue-router", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ fullPath: "/", query: {} }),
}));
// El modal se reduce a un botón que confirma.
vi.mock("@/shared/components", () => ({
  AvatarCore: { render: () => null },
  HeroCore: { render: () => null },
  ImageCore: { render: () => null },
  ModalConfirmationUi: {
    emits: ["confirm"],
    setup: (_: unknown, { emit }: { emit: (e: "confirm") => void }) => () =>
      h("button", { id: "confirm", onClick: () => emit("confirm") }),
  },
}));
vi.mock("@/modules/components/structure/index.vue", () => ({
  default: { render: () => null },
}));
vi.mock("@/modules/admin/components/NavVertical/index.vue", () => ({
  default: { render: () => null },
}));
vi.mock("@/modules/admin/stores/useUserStore", () => ({
  useUserStore: () => ({ setUserData: vi.fn(), user: {}, userData: {} }),
}));
vi.mock("@/modules/classroom/composables/useClassroomRole", async () => {
  const { ref } = await import("vue");
  return {
    useClassroomRole: () => ({
      fullName: ref(""),
      firstName: ref(""),
      user: ref(null),
      activeRole: ref(null),
      classroomRoles: ref([]),
      hasMultipleRoles: ref(false),
      switchRole: vi.fn(),
    }),
  };
});
vi.mock("@/modules/classroom/components/ui", () => ({
  AulaAvatar: { render: () => null },
}));

import { BusinessError } from "@/shared/errors/business.error";
import AdminLayout from "@/modules/admin/layouts/main.vue";
import ClassroomMenu from "@/modules/classroom/components/layout/classroom-user-menu.vue";

const failure = (httpCode: number) =>
  Object.assign(Object.create(BusinessError.prototype), {
    message: "fallo",
    code: "X",
    errors: {},
    httpCode,
  });

const flush = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  await nextTick();
};

let unmount = () => {};
async function logoutFrom(component: Component) {
  const root = document.createElement("div");
  const app = createApp(component);
  app.config.warnHandler = () => {};
  app.mount(root);
  unmount = () => app.unmount();
  root.querySelector<HTMLButtonElement>("#confirm")!.click();
  await flush();
}

beforeEach(() => {
  mocks.logout.mockReset();
  mocks.showWarning.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => unmount());

describe.each([
  ["panel", AdminLayout],
  ["aula", ClassroomMenu],
])("cierre de sesión del %s", (_, component) => {
  it("avisa si el servidor no confirma el cierre", async () => {
    mocks.logout.mockRejectedValue(failure(500));
    await logoutFrom(component);
    expect(mocks.showWarning).toHaveBeenCalledTimes(1);
  });

  it("no avisa si cierra bien", async () => {
    mocks.logout.mockResolvedValue(null);
    await logoutFrom(component);
    expect(mocks.logout).toHaveBeenCalledTimes(1);
    expect(mocks.showWarning).not.toHaveBeenCalled();
  });

  it("no avisa con 401: la sesión ya estaba cerrada", async () => {
    mocks.logout.mockRejectedValue(failure(401));
    await logoutFrom(component);
    expect(mocks.showWarning).not.toHaveBeenCalled();
  });
});
