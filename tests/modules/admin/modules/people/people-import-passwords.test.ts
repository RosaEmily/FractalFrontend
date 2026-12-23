import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";

const mocks = vi.hoisted(() => ({
  leaveGuard: vi.fn(),
  showConfirm: vi.fn(),
  call: vi.fn(),
  submit: vi.fn(),
}));

vi.mock("vue-router", () => ({ onBeforeRouteLeave: mocks.leaveGuard }));
vi.mock("@/shared/stores/useConfirmStore", () => ({
  useConfirmStore: () => ({ showConfirm: mocks.showConfirm }),
}));
vi.mock("@/modules/admin/modules/people/shared/import/worker-client", () => ({
  createImportWorker: () => ({ call: mocks.call, dispose: vi.fn() }),
}));
vi.mock("@/modules/admin/modules/people/shared/import/service", () => ({
  importService: { submit: mocks.submit },
}));

import { usePeopleImport } from "@/modules/admin/modules/people/shared/import/usePeopleImport";

let unmount = () => {};
function setup() {
  let api!: ReturnType<typeof usePeopleImport>;
  const app = createApp({
    setup() {
      api = usePeopleImport({
        kind: "students",
        entity: "estudiantes",
        columns: [],
      });
      return () => null;
    },
  });
  app.mount(document.createElement("div"));
  unmount = () => app.unmount();
  return api;
}

async function imported() {
  const api = setup();
  api.text.value = "datos";
  await api.read();
  await api.start();
  return api;
}

const leave = () => mocks.leaveGuard.mock.calls[0][0]() as Promise<boolean>;
const unloadBlocked = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.call.mockImplementation(async ({ type }: { type: string }) => {
    if (type === "analyze") return { total: 1, valid: 1, invalid: 0 };
    if (type === "page") return { rows: [], total: 1 };
    if (type === "batch") return [{}];
    if (type === "record") return { created: 1, failed: 0 };
    return new Blob(["csv"]);
  });
  mocks.submit.mockResolvedValue({ results: [] });
  mocks.showConfirm.mockImplementation((o: { reject: () => void }) =>
    o.reject(),
  );
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
});
afterEach(() => {
  unmount();
  vi.restoreAllMocks();
});

describe("contraseñas temporales de la importación", () => {
  it("sin cuentas creadas se puede salir sin preguntar", async () => {
    setup();
    await expect(leave()).resolves.toBe(true);
    expect(unloadBlocked()).toBe(false);
    expect(mocks.showConfirm).not.toHaveBeenCalled();
  });

  it("avisa al salir, recargar o reiniciar sin descargar el reporte", async () => {
    const api = await imported();

    expect(unloadBlocked()).toBe(true);
    await expect(leave()).resolves.toBe(false);
    await api.reset();
    expect(api.created.value).toBe(1);
    expect(mocks.showConfirm).toHaveBeenCalledTimes(2);
  });

  it("descargar las observaciones no cuenta: no llevan contraseñas", async () => {
    const api = await imported();
    await api.report(true);
    expect(unloadBlocked()).toBe(true);
  });

  it("tras descargar el reporte ya no avisa", async () => {
    const api = await imported();
    await api.report();

    expect(unloadBlocked()).toBe(false);
    await expect(leave()).resolves.toBe(true);
    expect(mocks.showConfirm).not.toHaveBeenCalled();
  });

  it("permite salir si la persona lo confirma", async () => {
    mocks.showConfirm.mockImplementation((o: { accept: () => void }) =>
      o.accept(),
    );
    const api = await imported();
    await api.reset();
    expect(api.created.value).toBe(0);
  });
});
