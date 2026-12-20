import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { ref } from "vue";

const getConfig = vi.fn();
const verify = vi.fn();

vi.mock("@/shared/services/security-config.service", () => ({
  default: { get: () => getConfig() },
}));
vi.mock("@/shared/utils/request", () => ({
  safeRequest: async (fn: () => Promise<unknown>) => {
    try {
      return { data: await fn(), error: null };
    } catch (e) {
      return { data: null, error: e };
    }
  },
}));
vi.mock("@/modules/auth/services/mfa.service", () => ({
  default: { verify: (b: unknown) => verify(b), resend: vi.fn() },
}));

import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import { useMfaStep } from "@/modules/auth/composables/useMfaStep";

describe("useSecurityConfigStore.showMfa", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    getConfig.mockReset();
  });

  it("no muestra 2FA hasta que carga la configuración", () => {
    expect(useSecurityConfigStore().showMfa).toBe(false);
  });

  it("con MFA apagado nunca se muestra", async () => {
    getConfig.mockResolvedValue({
      captcha: { enabled: true, ttl: 90 },
      mfa: { enabled: false },
    });
    const store = useSecurityConfigStore();
    await store.ensureLoaded();
    expect(store.showMfa).toBe(false);
  });

  it("si la carga falla se asume activo", async () => {
    getConfig.mockRejectedValue(new Error("red"));
    const store = useSecurityConfigStore();
    await store.ensureLoaded();
    expect(store.showMfa).toBe(true);
  });
});

describe("useMfaStep sin red", () => {
  it("conserva el código y explica cómo reintentar", async () => {
    verify.mockRejectedValue({ httpCode: 0, message: "Sin conexión." });
    const challenge = ref({
      challenge_id: "c",
      resend_in: 0,
    }) as never;
    const step = useMfaStep(challenge, {
      onSession: vi.fn(),
      onExpired: vi.fn(),
    });
    step.code.value = "123456";
    await step.submit();
    expect(step.code.value).toBe("123456");
    expect(step.error.value).toContain("reintentar");
  });
});
