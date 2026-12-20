import { createPinia, setActivePinia } from "pinia";
import { effectScope } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReauthStore } from "@/shared/stores/useReauthStore";

const reauth = vi.hoisted(() => vi.fn());
const reauthVerify = vi.hoisted(() => vi.fn());

vi.mock("@/modules/auth/services/mfa.service", () => ({
  default: { reauth, reauthVerify },
}));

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
import { useCountdown } from "@/modules/auth/composables/useCountdown";

describe("cola de reconfirmación", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("cancelar descarta también las peticiones que esperaban en la cola", async () => {
    const store = useReauthStore();
    const first = store.request({ mfa: false });
    const second = store.request({ mfa: false });

    await vi.waitFor(() => expect(store.visible).toBe(true));
    store.settle(null);

    await expect(first).resolves.toBeNull();
    await expect(second).resolves.toBeNull();
    expect(store.visible).toBe(false);
  });

  it("una petición nueva tras cancelar sí abre el diálogo", async () => {
    const store = useReauthStore();
    const first = store.request({ mfa: false });
    await vi.waitFor(() => expect(store.visible).toBe(true));
    store.settle(null);
    await first;

    const next = store.request({ mfa: true });
    await vi.waitFor(() => expect(store.visible).toBe(true));
    store.settle("ok");
    await expect(next).resolves.toBe("ok");
  });

  it("settle sin nadie esperando no hace nada", () => {
    const store = useReauthStore();
    store.settle("x");
    expect(store.visible).toBe(false);
  });
});

describe("diálogo de reconfirmación: carreras", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    reauth.mockReset();
    reauthVerify.mockReset();
  });

  const mount = () => {
    const scope = effectScope();
    const dialog = scope.run(() => useReauthDialog())!;
    return { dialog, store: useReauthStore(), scope };
  };

  it("una respuesta tardía tras cancelar no entrega el token a la siguiente acción", async () => {
    let release: (value: unknown) => void = () => {};
    reauth.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    const { dialog, store, scope } = mount();

    const first = store.request({ mfa: false });
    await vi.waitFor(() => expect(dialog.visible.value).toBe(true));
    dialog.password.value = "secreta";
    const pending = dialog.submit();
    dialog.cancel();
    await expect(first).resolves.toBeNull();

    const second = store.request({ mfa: false });
    await vi.waitFor(() => expect(dialog.visible.value).toBe(true));

    release({
      requires_code: false,
      resend_in: 0,
      expires_in: 0,
      token: "tardío",
    });
    await pending;

    // El token de la primera NO resolvió la segunda: sigue esperando.
    expect(dialog.visible.value).toBe(true);
    store.settle("propio");
    await expect(second).resolves.toBe("propio");
    scope.stop();
  });

  it("al reabrirse enseguida para otra acción empieza limpio", async () => {
    reauth.mockResolvedValue({
      requires_code: true,
      resend_in: 60,
      expires_in: 60,
    });
    const { dialog, store, scope } = mount();

    const first = store.request({ mfa: true });
    const second = store.request({ mfa: true });
    await vi.waitFor(() => expect(dialog.visible.value).toBe(true));
    dialog.password.value = "secreta";
    await dialog.submit();
    expect(dialog.step.value).toBe("code");

    reauthVerify.mockResolvedValue({ token: "t1" });
    dialog.code.value = "123456";
    await dialog.submit();
    await expect(first).resolves.toBe("t1");

    await vi.waitFor(() => expect(dialog.step.value).toBe("password"));
    expect(dialog.password.value).toBe("");
    expect(dialog.code.value).toBe("");
    store.settle(null);
    await second;
    scope.stop();
  });

  it("un 401 (sesión vencida) cierra el diálogo y cancela la acción", async () => {
    reauth.mockRejectedValue({ message: "Sesión vencida", httpCode: 401 });
    const { dialog, store, scope } = mount();

    const result = store.request({ mfa: false });
    await vi.waitFor(() => expect(dialog.visible.value).toBe(true));
    dialog.password.value = "secreta";
    await dialog.submit();

    await expect(result).resolves.toBeNull();
    expect(dialog.visible.value).toBe(false);
    scope.stop();
  });

  it("sin red conserva el código escrito para reintentar", async () => {
    reauth.mockResolvedValue({
      requires_code: true,
      resend_in: 60,
      expires_in: 60,
    });
    reauthVerify.mockRejectedValue({ message: "Sin conexión", httpCode: 0 });
    const { dialog, store, scope } = mount();

    const result = store.request({ mfa: true });
    await vi.waitFor(() => expect(dialog.visible.value).toBe(true));
    dialog.password.value = "secreta";
    await dialog.submit();
    dialog.code.value = "123456";
    await dialog.submit();

    expect(dialog.error.value).toBe("Sin conexión");
    expect(dialog.code.value).toBe("123456");
    store.settle(null);
    await result;
    scope.stop();
  });
});

describe("cuenta regresiva", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("se calcula contra la hora límite aunque el intervalo se atrase", () => {
    const scope = effectScope();
    const countdown = scope.run(() => useCountdown())!;
    countdown.start(60);

    // La pestaña estuvo en segundo plano: pasaron 45 s pero solo corrió un tick.
    vi.setSystemTime(Date.now() + 45_000);
    vi.advanceTimersByTime(1000);
    expect(countdown.secondsLeft.value).toBeLessThanOrEqual(15);
    expect(countdown.secondsLeft.value).toBeGreaterThan(10);

    vi.advanceTimersByTime(20_000);
    expect(countdown.secondsLeft.value).toBe(0);
    scope.stop();
  });

  it("reset y desmontaje detienen el temporizador", () => {
    const scope = effectScope();
    const countdown = scope.run(() => useCountdown())!;
    countdown.start(10);
    countdown.reset();
    expect(countdown.secondsLeft.value).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    scope.stop();
  });
});
