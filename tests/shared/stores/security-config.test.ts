import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";

const get = vi.fn();
vi.mock("@/shared/services/security-config.service", () => ({
  default: { get: () => get() },
}));

vi.mock("@/shared/utils/request", () => ({
  safeRequest: async (fn: () => Promise<unknown>) => {
    try {
      return { data: await fn() };
    } catch {
      return { data: null };
    }
  },
}));

import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";

describe("configuración de seguridad", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    get.mockReset();
  });

  it("por defecto todo está activo", () => {
    const store = useSecurityConfigStore();
    expect(store.captchaEnabled).toBe(true);
    expect(store.mfaEnabled).toBe(true);
    expect(store.captchaTtl).toBe(90);
  });

  it("toma los interruptores y la vigencia del API, con una sola petición", async () => {
    get.mockResolvedValue({
      captcha: { enabled: false, ttl: 120 },
      mfa: { enabled: false },
    });
    const store = useSecurityConfigStore();
    await Promise.all([store.ensureLoaded(), store.ensureLoaded()]);
    await store.ensureLoaded();
    expect(get).toHaveBeenCalledTimes(1);
    expect(store.captchaEnabled).toBe(false);
    expect(store.mfaEnabled).toBe(false);
    expect(store.captchaTtl).toBe(120);
  });

  it("si la consulta falla conserva todo activo y reintenta después", async () => {
    get.mockRejectedValueOnce(new Error("red"));
    const store = useSecurityConfigStore();
    await store.ensureLoaded();
    expect(store.captchaEnabled).toBe(true);
    get.mockResolvedValue({
      captcha: { enabled: false, ttl: 90 },
      mfa: { enabled: true },
    });
    await store.ensureLoaded();
    expect(store.captchaEnabled).toBe(false);
  });
});
