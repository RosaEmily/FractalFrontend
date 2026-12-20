import { beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";

const enableOtpEmail = vi.hoisted(() => vi.fn());
const confirmOtpEmail = vi.hoisted(() => vi.fn());

vi.mock("@/modules/auth/services/mfa.service", () => ({
  default: { enableOtpEmail, confirmOtpEmail },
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

import { useTwoFactorSetup } from "@/modules/auth/composables/useTwoFactorSetup";

const setup = () => {
  const scope = effectScope();
  return { wizard: scope.run(() => useTwoFactorSetup())!, scope };
};

describe("asistente de activación (en la tarjeta)", () => {
  beforeEach(() => {
    enableOtpEmail.mockReset();
    confirmOtpEmail.mockReset();
  });

  it("primero la contraseña: sin ella no se pide ningún código", async () => {
    const { wizard, scope } = setup();

    await wizard.submit();

    expect(enableOtpEmail).not.toHaveBeenCalled();
    expect(wizard.error.value).toBe("Ingresa tu contraseña.");
    expect(wizard.step.value).toBe("password");
    scope.stop();
  });

  it("una contraseña incorrecta no avanza al paso del código", async () => {
    enableOtpEmail.mockRejectedValue({
      message: "La contraseña no es correcta.",
    });
    const { wizard, scope } = setup();

    wizard.password.value = "mala";
    await wizard.submit();

    expect(wizard.step.value).toBe("password");
    expect(wizard.error.value).toBe("La contraseña no es correcta.");
    scope.stop();
  });

  it("contraseña correcta, código y códigos de recuperación, en ese orden", async () => {
    enableOtpEmail.mockResolvedValue({ resend_in: 300, expires_in: 300 });
    confirmOtpEmail.mockResolvedValue({
      recovery_codes: ["AAAAA-BBBBB", "CCCCC-DDDDD"],
    });
    const { wizard, scope } = setup();

    wizard.password.value = "secreta";
    await wizard.submit();
    expect(wizard.step.value).toBe("code");
    expect(wizard.secondsLeft.value).toBe(300);

    wizard.code.value = " 654321 ";
    await wizard.submit();

    expect(confirmOtpEmail).toHaveBeenCalledWith({
      password: "secreta",
      code: "654321",
    });
    expect(wizard.step.value).toBe("codes");
    expect(wizard.recoveryCodes.value).toEqual(["AAAAA-BBBBB", "CCCCC-DDDDD"]);
    // La contraseña no se conserva una vez activado.
    expect(wizard.password.value).toBe("");
    scope.stop();
  });

  it("un código incorrecto lo limpia y deja reintentar", async () => {
    enableOtpEmail.mockResolvedValue({ resend_in: 300, expires_in: 300 });
    confirmOtpEmail.mockRejectedValue({
      message: "El código es incorrecto o venció.",
    });
    const { wizard, scope } = setup();

    wizard.password.value = "secreta";
    await wizard.submit();
    wizard.code.value = "000000";
    await wizard.submit();

    expect(wizard.step.value).toBe("code");
    expect(wizard.code.value).toBe("");
    expect(wizard.error.value).toBe("El código es incorrecto o venció.");
    scope.stop();
  });
});
