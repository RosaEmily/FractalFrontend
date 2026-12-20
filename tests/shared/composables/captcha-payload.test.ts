import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";

vi.mock("@/shared/utils/request", () => ({
  safeRequest: async () => ({ data: null }),
}));
vi.mock("@/shared/services/captcha.service", () => ({
  default: { get: vi.fn() },
}));
vi.mock("@/shared/services/security-config.service", () => ({
  default: { get: vi.fn() },
}));

import { useCaptcha } from "@/shared/composables/useCaptcha";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";

describe("useCaptcha.payload", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("con el captcha activo envía token y respuesta", () => {
    const captcha = useCaptcha();
    captcha.token.value = "tok";
    captcha.answer.value = "ABC123";

    expect(captcha.payload()).toEqual({
      captcha_token: "tok",
      captcha_answer: "ABC123",
    });
  });

  it("con CAPTCHA_ENABLED=false no envía ningún campo de captcha", () => {
    useSecurityConfigStore().captchaEnabled = false;
    const captcha = useCaptcha();
    captcha.token.value = "";
    captcha.answer.value = "";

    expect(captcha.payload()).toEqual({});
    expect(captcha.filled.value).toBe(true);
  });
});
