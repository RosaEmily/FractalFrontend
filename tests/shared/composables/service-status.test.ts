import { afterEach, describe, expect, it, vi } from "vitest";
// @vitest-environment jsdom
import { createApp, defineComponent, h } from "vue";
import {
  reportServiceFailure,
  reportServiceSuccess,
  useServiceReload,
  useServiceStatus,
} from "@/shared/composables/useServiceStatus";

const screen = (reload: () => void) => {
  const app = createApp(
    defineComponent({
      setup() {
        useServiceReload(reload);
        return () => h("div");
      },
    }),
  );
  app.mount(document.createElement("div"));
  return app;
};

describe("estado del servicio", () => {
  afterEach(() => {
    reportServiceSuccess();
    vi.useRealTimers();
  });

  it("reintenta a los 5, 15 y 30 s y después se detiene", async () => {
    vi.useFakeTimers();
    const reload = vi.fn(() => reportServiceFailure());
    const app = screen(reload);

    reportServiceFailure();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(reload).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(15_000);
    await vi.advanceTimersByTimeAsync(30_000);
    await vi.advanceTimersByTimeAsync(120_000);

    expect(reload).toHaveBeenCalledTimes(3);
    expect(useServiceStatus().degraded.value).toBe(true);
    app.unmount();
  });

  it("se apaga cuando la API responde y no reintenta", () => {
    vi.useFakeTimers();
    const reload = vi.fn();
    const app = screen(reload);

    reportServiceFailure();
    reportServiceSuccess();
    vi.advanceTimersByTime(60_000);

    expect(useServiceStatus().degraded.value).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    app.unmount();
  });
});
