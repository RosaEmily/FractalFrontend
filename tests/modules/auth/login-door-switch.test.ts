// El segundo paso puede terminar cuando la pantalla ya muestra la otra puerta.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";
import {
  clearSession,
  hasSession,
  setSessionUser,
  ZONE_HEADER,
} from "@/shared/utils/session";

const mocks = vi.hoisted(() => ({
  me: vi.fn(),
  logout: vi.fn(),
  login: vi.fn(),
  replace: vi.fn(),
  loadCaptcha: vi.fn(),
  route: null as unknown as {
    name: string;
    meta: { loginVariant: string };
    query: Record<string, string>;
  },
}));

vi.mock("@/modules/admin/services/auth.service", () => ({
  default: { me: mocks.me, logout: mocks.logout },
}));
vi.mock("@/modules/auth/services/auth.service", () => ({
  default: { login: mocks.login },
}));
vi.mock("@/shared/stores/useToastStore", () => ({
  useToastStore: () => ({ showToastSuccess: vi.fn() }),
}));
vi.mock("@/shared/composables/useCaptcha", () => ({
  useCaptcha: () => ({
    load: mocks.loadCaptcha,
    payload: () => ({}),
    filled: { value: true },
  }),
}));
vi.mock("@/shared/utils/request", () => ({
  safeRequest: async (action: () => Promise<unknown>) => ({
    status: true,
    data: await action(),
    error: null,
  }),
}));
vi.mock("vue-router", async () => {
  const { reactive } = await import("vue");
  mocks.route = reactive({
    name: "login",
    meta: { loginVariant: "admin" },
    query: {},
  });
  return {
    useRouter: () => ({ replace: mocks.replace }),
    useRoute: () => mocks.route,
  };
});

import { createPinia } from "pinia";
import { useLogin } from "@/modules/auth/composables/useLogin";

let unmount = () => {};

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

const openDoor = async (zone: "admin" | "classroom") => {
  mocks.route.name = zone === "admin" ? "login" : "classroom-login";
  mocks.route.meta = { loginVariant: zone };
  await nextTick();
};

const session = (zone: string) => ({
  expires_at: new Date(Date.now() + 3_600_000).toISOString(),
  zone,
  roles: [],
});

const challenge = { mfa_required: true as const, challenge_id: "c" };

const submit = async (login: ReturnType<typeof useLogin>) => {
  login.fields.email.value = "persona@example.test";
  login.fields.password.value = "Clave-de-prueba-1";
  await login.onSubmit();
};

beforeEach(async () => {
  vi.clearAllMocks();
  clearSession("admin");
  clearSession("classroom");
  if (mocks.route) await openDoor("admin");
});
afterEach(() => unmount());

describe("cambio de puerta", () => {
  it("descarta el desafío y la elección de rol pendientes", async () => {
    const login = mount();
    login.challenge.value = challenge as never;
    login.pendingRoles.value = ["STUDENT", "TEACHER"];

    await openDoor("classroom");

    expect(login.challenge.value).toBeNull();
    expect(login.pendingRoles.value).toEqual([]);
  });

  it("cierra la sesión del aula si se abandona la elección de rol", async () => {
    const login = mount();
    await openDoor("classroom");
    login.pendingRoles.value = ["STUDENT", "TEACHER"];

    await openDoor("admin");

    expect(mocks.logout).toHaveBeenCalledWith({
      headers: { [ZONE_HEADER]: "classroom" },
    });
  });

  it.each(["desafío", "elección de rol"])(
    "pide otro captcha al descartar: %s",
    async (step) => {
      const login = mount();
      if (step === "desafío") login.challenge.value = challenge as never;
      else login.pendingRoles.value = ["STUDENT", "TEACHER"];
      mocks.loadCaptcha.mockClear();

      await openDoor("classroom");

      expect(mocks.loadCaptcha).toHaveBeenCalledTimes(1);
    },
  );

  it("ignora un desafío que llega después de cambiar de puerta", async () => {
    let answer!: (value: unknown) => void;
    mocks.login.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const login = mount();
    const pending = submit(login);
    await vi.waitFor(() => expect(mocks.login).toHaveBeenCalled());

    await openDoor("classroom");
    mocks.loadCaptcha.mockClear();
    answer({ kind: "mfa", challenge });
    await pending;

    expect(login.challenge.value).toBeNull();
    expect(login.loading.value).toBe(false);
    expect(mocks.loadCaptcha).toHaveBeenCalledTimes(1);
  });

  it("termina el acceso en la zona de la sesión, no en la de la pantalla", async () => {
    mocks.me.mockResolvedValue({ id: 1, roles: [{ name: "ADMIN" }] });
    const login = mount();
    await openDoor("classroom");
    mocks.route.query = { redirect: "/aula/cursos" };

    await login.onMfaSession(session("admin") as never);
    mocks.route.query = {};

    expect(mocks.me).toHaveBeenCalledWith({
      headers: { [ZONE_HEADER]: "admin" },
    });
    expect(mocks.logout).not.toHaveBeenCalled();
    expect(hasSession("admin")).toBe(true);
    expect(hasSession("classroom")).toBe(false);
    expect(mocks.replace).toHaveBeenCalledWith({ name: "admin-home" });
  });

  it("cierra la sesión de su zona si el acceso no se completa", async () => {
    mocks.me.mockResolvedValue(null);
    const login = mount();
    setSessionUser(
      "classroom",
      JSON.stringify({ id: 9 }),
      session("x").expires_at,
    );
    await openDoor("classroom");

    await login.onMfaSession(session("admin") as never);

    expect(mocks.logout).toHaveBeenCalledWith({
      headers: { [ZONE_HEADER]: "admin" },
    });
    expect(hasSession("classroom")).toBe(true);
  });
});
