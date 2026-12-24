import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h } from "vue";
import { ZONE_HEADER } from "@/shared/utils/session";

const mocks = vi.hoisted(() => ({
  me: vi.fn(),
  logout: vi.fn(),
  variant: "admin",
}));

vi.mock("@/modules/admin/services/auth.service", () => ({
  default: { me: mocks.me, logout: mocks.logout },
}));
vi.mock("@/shared/stores/useToastStore", () => ({
  useToastStore: () => ({ showToastSuccess: vi.fn() }),
}));
vi.mock("@/shared/composables/useCaptcha", () => ({
  useCaptcha: () => ({
    load: vi.fn(),
    payload: () => ({}),
    filled: { value: true },
  }),
}));
vi.mock("vue-router", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useRoute: () => ({
    name: "login",
    meta: { loginVariant: mocks.variant },
    query: {},
  }),
}));

import { createPinia } from "pinia";
import { useLogin } from "@/modules/auth/composables/useLogin";

let unmount = () => {};
afterEach(() => unmount());

const mount = () => {
  let login!: ReturnType<typeof useLogin>;
  const app = createApp({
    setup: () => {
      login = useLogin();
      return () => h("div");
    },
  });
  app.use(createPinia());
  app.mount(document.createElement("div"));
  unmount = () => app.unmount();
  return login;
};

describe.each(["admin", "classroom"])("login de %s", (zone) => {
  it("me() y logout() declaran la zona de la puerta", async () => {
    mocks.variant = zone;
    mocks.me.mockReset().mockResolvedValue(null);
    mocks.logout.mockReset().mockResolvedValue(null);

    await mount().onMfaSession({
      expires_at: new Date(Date.now() + 3_600_000).toISOString(),
      zone,
      roles: [],
    });

    const config = { headers: { [ZONE_HEADER]: zone } };
    expect(mocks.me).toHaveBeenCalledWith(config);
    expect(mocks.logout).toHaveBeenCalledWith(config);
  });
});
