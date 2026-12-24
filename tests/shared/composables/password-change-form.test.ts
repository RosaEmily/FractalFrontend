import { createPinia, setActivePinia } from "pinia";
import { createApp, defineComponent } from "vue";
import { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.hoisted(() => vi.fn());

vi.mock("@/shared/stores/useToastStore", () => ({
  useToastStore: () => ({ showToastError: toast }),
}));

vi.mock("@/shared/composables/useCaptcha", () => ({
  useCaptcha: () => ({
    filled: { value: true },
    payload: () => ({}),
    load: vi.fn(),
  }),
}));

import apiClient from "@/shared/helpers/axios/api-fractal";
import { setErrorScreenHandler } from "@/shared/utils/session";
import { usePasswordChangeForm } from "@/shared/composables/usePasswordChangeForm";

const MESSAGE = "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.";
const errorScreen = vi.fn();

/** La API responde 429 con `retry_after` en `details`, que no es un error de campo. */
(apiClient as unknown as { axios: AxiosInstance }).axios.defaults.adapter = async (
  config: InternalAxiosRequestConfig,
) => {
  throw new AxiosError("429", "ERR_BAD_REQUEST", config, {}, {
    status: 429,
    statusText: "",
    headers: {},
    config,
    data: {
      error: { code: "TOO_MANY_REQUESTS", message: MESSAGE, details: { retry_after: 600 } },
    },
  });
};

const mount = () => {
  let form!: ReturnType<typeof usePasswordChangeForm>;
  const onChanged = vi.fn();
  const app = createApp(
    defineComponent({
      setup() {
        form = usePasswordChangeForm(onChanged);
        return () => null;
      },
    }),
  );
  app.mount(document.createElement("div"));
  return { form, app, onChanged };
};

describe("cambio de contraseña: límite de intentos", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    setErrorScreenHandler(errorScreen);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("muestra el mensaje de la API sin salir del formulario", async () => {
    const { form, app, onChanged } = mount();
    form.fields.current_password.value = "Anterior#2026x";
    form.fields.password.value = "Siguiente#2027y";
    form.fields.password_confirmation.value = "Siguiente#2027y";

    await form.submit(vi.fn())();

    await vi.waitFor(() => expect(toast).toHaveBeenCalledWith({ detail: MESSAGE }));
    expect(errorScreen).not.toHaveBeenCalled();
    expect(onChanged).not.toHaveBeenCalled();
    expect(form.fields.current_password.value).toBe("Anterior#2026x");
    app.unmount();
  });
});
