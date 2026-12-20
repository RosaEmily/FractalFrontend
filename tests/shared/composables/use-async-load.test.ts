import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAsyncLoad } from "@/shared/composables/useAsyncLoad";

vi.mock("@/shared/stores/useAlertStore", () => ({
  useAlertStore: () => ({ showError: () => {}, showGlobalError: () => {} }),
}));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("useAsyncLoad", () => {
  it("carga y deja loading en false", async () => {
    const { data, loading, failed, run } = useAsyncLoad(async () => 5);
    expect(loading.value).toBe(true);
    await run();
    expect(data.value).toBe(5);
    expect(loading.value).toBe(false);
    expect(failed.value).toBe(false);
  });

  it("marca failed y conserva el último dato bueno", async () => {
    let fail = false;
    const { data, failed, loading, run } = useAsyncLoad(
      async () => {
        if (fail) throw new Error("x");
        return 1;
      },
      { showAlert: false },
    );
    await run();
    fail = true;
    await run();
    expect(failed.value).toBe(true);
    expect(loading.value).toBe(false);
    expect(data.value).toBe(1);
  });

  it("una petición cancelada (null) no cuenta como fallo", async () => {
    const { failed, loading, run } = useAsyncLoad(
      () => Promise.reject(null),
      { showAlert: false },
    );
    await run();
    expect(failed.value).toBe(false);
    expect(loading.value).toBe(true);
  });

  it("una respuesta lenta no pisa a la más nueva", async () => {
    const resolvers: ((v: string) => void)[] = [];
    const { data, run } = useAsyncLoad(
      (tag: string) => new Promise<string>((r) => { void tag; resolvers.push(r); }),
    );
    const first = run("a");
    const second = run("b");
    resolvers[1]!("nuevo");
    await second;
    resolvers[0]!("viejo");
    await first;
    expect(data.value).toBe("nuevo");
  });

  it("refresh no vuelve a loading", async () => {
    const { loading, run, refresh } = useAsyncLoad(async () => 1);
    await run();
    const p = refresh();
    expect(loading.value).toBe(false);
    await p;
  });
});
