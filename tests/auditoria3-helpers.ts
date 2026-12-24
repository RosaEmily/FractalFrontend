import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { createApp, defineComponent, h, nextTick, type Component } from "vue";

export interface Call {
  method: string;
  url: string;
  zone: string;
  timeout: number | undefined;
}

export type Reply = (call: Call) => { status?: number; data?: unknown } | Promise<{ status?: number; data?: unknown }>;

/**
 * Red simulada a nivel de adaptador: ejercita el cliente real (interceptores incluidos)
 * sin abrir ninguna conexión. Llamar ANTES de importar (dinámicamente) la app.
 */
export function fakeNetwork(reply: Reply): Call[] {
  const calls: Call[] = [];
  axios.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const call: Call = {
      method: String(config.method),
      url: String(config.url),
      zone: String(config.headers?.["X-Fractal-Zone"] ?? ""),
      timeout: config.timeout,
    };
    calls.push(call);
    const { status = 200, data = null } = await reply(call);
    const response = {
      data: status < 400 ? { success: true, data } : { success: false, error: {} },
      status,
      statusText: String(status),
      headers: {},
      config,
    };
    if (status >= 400) throw new AxiosError("http", "ERR_BAD_REQUEST", config, {}, response);
    return response;
  };
  return calls;
}

export const flush = async (times = 5) => {
  for (let i = 0; i < times; i++) {
    await new Promise((resolve) => setTimeout(resolve));
    await nextTick();
  }
};

export function mount(component: Component, props: Record<string, unknown> = {}, setup?: (app: ReturnType<typeof createApp>) => void) {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const app = createApp(component, props);
  app.directive("tooltip", {});
  setup?.(app);
  app.mount(root);
  return { root, unmount: () => (app.unmount(), root.remove()) };
}

/** Ejecuta un composable dentro de un componente (para que corran sus `onMounted`). */
export function host<T>(composable: () => T, setup?: (app: ReturnType<typeof createApp>) => void) {
  let result!: T;
  const view = mount(
    defineComponent({
      setup() {
        result = composable();
        return () => h("div");
      },
    }),
    {},
    setup,
  );
  return { result, ...view };
}
