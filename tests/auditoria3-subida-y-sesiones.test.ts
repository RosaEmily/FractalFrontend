// F-08 (timeout de subida) y F-14 (tope de 200 sesiones).
import { describe, expect, it, vi } from "vitest";
import { createPinia } from "pinia";
import ToastService from "primevue/toastservice";
import { fakeNetwork, flush, host } from "./auditoria3-helpers";

vi.mock("vue-router", () => ({ useRoute: () => ({ params: { id: "5" }, query: {} }) }));

const calls = fakeNetwork(({ url }) => ({ data: url.includes("materials") ? {} : null }));

const TOTAL = 201;
const session = (i: number) => ({ id: i, scheduleId: 1, sessionDateRaw: "2026-01-05", startTime: "19:00", endTime: "21:00", status: 0 });
const list = vi.fn(async ({ page = 1, limit = 10 }: { page?: number; limit?: number }) => {
  const size = Math.min(limit, 200); // Pagination::MAX_LIMIT de la API
  const items = Array.from({ length: TOTAL }, (_, i) => session(i + 1)).slice((page - 1) * size, page * size);
  return { items, meta: { total: TOTAL } };
});
const bulkStore = vi.fn(async (body: { sessions: unknown[] }) => ({ created: 0, updated: body.sessions.length, skipped: [] }));
vi.mock("@/modules/admin/modules/enrollments/modules/class-sessions/services/class-session.service", () => ({
  default: { list: (params: never) => list(params), bulkStore: (body: never) => bulkStore(body) },
}));
vi.mock("@/modules/admin/modules/catalog/modules/offers/services/offer.service", () => ({
  default: {
    edit: async () => ({ courseItems: [] }),
    suggestedSessions: async () => [],
  },
}));

describe("F-08: subida de material", () => {
  it("no usa el timeout global de 10 s (acepta archivos de hasta 50 MB)", async () => {
    const { default: teacherService } = await import("@/modules/classroom/services/teacher.service");

    await teacherService.uploadMaterial(1, new File(["x"], "clase.pdf"));

    const { timeout } = calls.find((c) => c.url.includes("materials"))!;
    expect(timeout === 0 || (timeout ?? 0) >= 60_000, `timeout=${timeout}`).toBe(true);
  });
});

describe("F-14: programa con 201 sesiones", () => {
  it("las carga todas y permite guardar", async () => {
    const { useManageSessions } = await import("@/modules/admin/modules/catalog/modules/offers/composables/useManageSessions");
    const { result, unmount } = host(() => useManageSessions(), (app) => app.use(createPinia()).use(ToastService));
    await flush();

    expect(result.incomplete.value).toBe(false);
    expect(result.rows.value).toHaveLength(TOTAL);
    expect(new Set(result.rows.value.map((r) => r.key)).size).toBe(TOTAL);
    unmount();
  });

  it("guarda en bloques de 500", async () => {
    const { useManageSessions } = await import("@/modules/admin/modules/catalog/modules/offers/composables/useManageSessions");
    const { result, unmount } = host(() => useManageSessions(), (app) => app.use(createPinia()).use(ToastService));
    await flush();
    const [row] = result.rows.value;
    result.rows.value = Array.from({ length: 1001 }, () => ({ ...row! }));

    await result.onSubmit();

    expect(bulkStore.mock.calls.map(([body]) => body.sessions.length)).toEqual([500, 500, 1]);
    unmount();
  });

  it("solo hay cambios sin guardar después de tocar algo", async () => {
    const { useManageSessions } = await import("@/modules/admin/modules/catalog/modules/offers/composables/useManageSessions");
    const { result, unmount } = host(() => useManageSessions(), (app) => app.use(createPinia()).use(ToastService));
    await flush();

    expect(result.dirty.value).toBe(false);
    result.rows.value[0]!.topic = "Nuevo tema";
    expect(result.dirty.value).toBe(true);
    unmount();
  });
});
