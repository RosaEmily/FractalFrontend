import { beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, ref } from "vue";
import { authAdapter } from "@/modules/auth/adapters/auth.adapter";
import type { MfaChallenge } from "@/modules/auth/models/mfa.model";

const verify = vi.hoisted(() => vi.fn());
const resend = vi.hoisted(() => vi.fn());

vi.mock("@/modules/auth/services/mfa.service", () => ({
  default: { verify, resend },
}));

/* `safeRequest` real arrastra el store de alertas (componentes .vue): aquí solo importa el contrato. */
vi.mock("@/shared/utils/request", () => ({
  safeRequest: async (action: () => Promise<unknown>) => {
    try {
      return { status: true, data: await action(), error: null };
    } catch (e) {
      return { status: false, data: null, error: e };
    }
  },
}));

import { useMfaStep } from "@/modules/auth/composables/useMfaStep";

const challenge = (): MfaChallenge => ({
  mfa_required: true,
  challenge_id: "a".repeat(64),
  factor: "otp_email",
  steps: 1,
  email_hint: "a***@gmail.com",
  expires_in: 600,
  resend_in: 60,
  recovery_available: true,
});

const setup = () => {
  const handlers = { onSession: vi.fn(async () => {}), onExpired: vi.fn() };
  const scope = effectScope();
  const step = scope.run(() => useMfaStep(ref(challenge()), handlers))!;
  return { step, handlers, scope };
};

describe("adaptador del login", () => {
  it("distingue la sesión abierta del desafío del paso 2", () => {
    expect(
      authAdapter.result({ expires_at: "x", zone: "admin", roles: ["ADMIN"] }),
    ).toMatchObject({ kind: "session" });
    expect(authAdapter.result(challenge())).toMatchObject({ kind: "mfa" });
  });
});

describe("paso 2 del login", () => {
  beforeEach(() => {
    verify.mockReset();
    resend.mockReset();
  });

  it("no envía un código vacío", async () => {
    const { step, scope } = setup();
    await step.submit();

    expect(verify).not.toHaveBeenCalled();
    expect(step.error.value).toBe("Ingresa el código.");
    scope.stop();
  });

  it("con el código correcto abre la sesión", async () => {
    verify.mockResolvedValue({
      kind: "session",
      session: { expires_at: "2030-01-01" },
    });
    const { step, handlers, scope } = setup();
    step.code.value = "123456";
    await step.submit();

    expect(verify).toHaveBeenCalledWith({
      challenge_id: "a".repeat(64),
      code: "123456",
      type: undefined,
    });
    expect(handlers.onSession).toHaveBeenCalledWith(
      expect.objectContaining({ expires_at: "2030-01-01" }),
    );
    scope.stop();
  });

  it("un código de recuperación se manda con su tipo", async () => {
    verify.mockResolvedValue({ kind: "session", session: { expires_at: "x" } });
    const { step, scope } = setup();
    step.toggleRecovery();
    step.code.value = "ABCDE-FGHJK";
    await step.submit();

    expect(verify.mock.calls[0][0].type).toBe("recovery");
    scope.stop();
  });

  it("el reenvío espera la cuenta regresiva", async () => {
    const { step, scope } = setup();
    expect(step.secondsLeft.value).toBe(60);
    await step.resend();

    expect(resend).not.toHaveBeenCalled();
    scope.stop();
  });
});
