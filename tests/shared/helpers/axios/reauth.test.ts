import axios from "axios";
import { createPinia, setActivePinia } from "pinia";
import { effectScope } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiRequest } from "@/shared/helpers/axios/base";
import { REAUTH_HEADER, setReauthHandler } from "@/shared/helpers/axios/reauth";
import { ErrorCode } from "@/shared/constants/error-code";
import { useReauthStore } from "@/shared/stores/useReauthStore";

const reauth = vi.hoisted(() => vi.fn());
const reauthVerify = vi.hoisted(() => vi.fn());

vi.mock("@/modules/auth/services/mfa.service", () => ({
  default: { reauth, reauthVerify },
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

import { useReauthDialog } from "@/modules/auth/composables/useReauthDialog";

/** API simulada: pide reconfirmar (428) hasta que llega un token válido. */
const client = (validToken = "tok-1") => {
  const calls: { url?: string; token?: string }[] = [];
  const instance = axios.create({
    adapter: async (config) => {
      const token = config.headers.get(REAUTH_HEADER) as string | undefined;
      calls.push({ url: config.url, token });
      if (token !== validToken) {
        return Promise.reject(
          Object.assign(new Error("428"), {
            isAxiosError: true,
            config,
            response: {
              status: 428,
              statusText: "Precondition Required",
              headers: {},
              config,
              data: {
                success: false,
                data: null,
                error: {
                  code: "REAUTH_REQUIRED",
                  message: "Confirma tu identidad para continuar.",
                  details: { mfa: true },
                },
              },
            },
          }),
        );
      }
      return {
        data: { success: true, data: { ok: true } },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    },
  });
  return { api: new ApiRequest(instance), calls };
};

describe("reconfirmación transparente (428)", () => {
  beforeEach(() => setReauthHandler(null));

  it("pide el token, reintenta UNA vez con el header y devuelve el resultado", async () => {
    const handler = vi.fn(async () => "tok-1");
    setReauthHandler(handler);
    const { api, calls } = client();

    const resp = await api.post("/profile", { a: 1 });

    expect(resp.data).toEqual({ ok: true });
    expect(handler).toHaveBeenCalledWith({ mfa: true });
    expect(calls.map((c) => c.token)).toEqual([undefined, "tok-1"]);
  });

  it("si la persona cancela falla con REAUTH_CANCELLED y no reintenta", async () => {
    setReauthHandler(async () => null);
    const { api, calls } = client();

    await expect(api.post("/profile", {})).rejects.toMatchObject({
      code: ErrorCode.REAUTH_CANCELLED,
    });
    expect(calls).toHaveLength(1);
  });

  it("si el token entregado tampoco vale no entra en bucle", async () => {
    const handler = vi.fn(async () => "malo");
    setReauthHandler(handler);
    const { api, calls } = client();

    await expect(api.post("/profile", {})).rejects.toMatchObject({
      code: ErrorCode.REAUTH_REQUIRED,
    });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(calls).toHaveLength(2);
  });

  it("sin manejador registrado se trata como cancelado", async () => {
    const { api } = client();

    await expect(api.delete("/sessions/1")).rejects.toMatchObject({
      code: ErrorCode.REAUTH_CANCELLED,
    });
  });
});

describe("store de reconfirmación", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("abre el diálogo y entrega el token al terminar", async () => {
    const store = useReauthStore();
    const pending = store.request({ mfa: false });

    await vi.waitFor(() => expect(store.visible).toBe(true));
    expect(store.mfa).toBe(false);
    store.settle("abc");

    await expect(pending).resolves.toBe("abc");
    expect(store.visible).toBe(false);
  });

  it("atiende las peticiones de una en una (el token es de un solo uso)", async () => {
    const store = useReauthStore();
    const first = store.request({ mfa: true });
    const second = store.request({ mfa: false });

    await vi.waitFor(() => expect(store.mfa).toBe(true));
    store.settle("uno");
    await expect(first).resolves.toBe("uno");

    // La segunda abre su propio diálogo recién cuando termina la primera.
    await vi.waitFor(() => expect(store.visible).toBe(true));
    expect(store.mfa).toBe(false);
    store.settle(null);
    await expect(second).resolves.toBeNull();
  });
});

describe("diálogo de reconfirmación", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    reauth.mockReset();
    reauthVerify.mockReset();
  });

  const open = (mfa: boolean) => {
    const scope = effectScope();
    const dialog = scope.run(() => useReauthDialog())!;
    const store = useReauthStore();
    const result = store.request({ mfa });
    return { dialog, store, result, scope };
  };

  it("sin doble factor termina con el token tras la contraseña", async () => {
    reauth.mockResolvedValue({
      requires_code: false,
      resend_in: 0,
      expires_in: 0,
      token: "t1",
    });
    const { dialog, result, scope } = open(false);

    await vi.waitFor(() => expect(dialog.visible.value).toBe(true));
    dialog.password.value = "secreta";
    await dialog.submit();

    await expect(result).resolves.toBe("t1");
    expect(reauth).toHaveBeenCalledWith("secreta");
    scope.stop();
  });

  it("con doble factor pasa al código y termina al verificarlo", async () => {
    reauth.mockResolvedValue({
      requires_code: true,
      resend_in: 300,
      expires_in: 300,
    });
    reauthVerify.mockResolvedValue({ token: "t2" });
    const { dialog, result, scope } = open(true);

    await vi.waitFor(() => expect(dialog.visible.value).toBe(true));
    dialog.password.value = "secreta";
    await dialog.submit();

    expect(dialog.step.value).toBe("code");
    expect(dialog.secondsLeft.value).toBe(300);

    dialog.code.value = " 123456 ";
    await dialog.submit();

    await expect(result).resolves.toBe("t2");
    expect(reauthVerify).toHaveBeenCalledWith("123456");
    scope.stop();
  });

  it("una contraseña incorrecta muestra el error y se queda en el paso 1", async () => {
    reauth.mockRejectedValue({ message: "La contraseña no es correcta." });
    const { dialog, store, scope } = open(true);

    await vi.waitFor(() => expect(dialog.visible.value).toBe(true));
    dialog.password.value = "mala";
    await dialog.submit();

    expect(dialog.step.value).toBe("password");
    expect(dialog.error.value).toBe("La contraseña no es correcta.");
    store.settle(null);
    scope.stop();
  });

  it("no manda nada si falta la contraseña y borra todo al cancelar", async () => {
    const { dialog, result, scope } = open(false);

    await vi.waitFor(() => expect(dialog.visible.value).toBe(true));
    await dialog.submit();
    expect(reauth).not.toHaveBeenCalled();
    expect(dialog.error.value).toBe("Ingresa tu contraseña.");

    dialog.password.value = "algo";
    dialog.cancel();
    await expect(result).resolves.toBeNull();
    await vi.waitFor(() => expect(dialog.password.value).toBe(""));
    scope.stop();
  });
});
