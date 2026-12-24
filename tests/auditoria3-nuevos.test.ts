/* eslint-disable @typescript-eslint/no-explicit-any -- dobles de prueba */
// N-01 (rangos sobre columnas de instante) y N-02 (comentario vacío en notas en bloque).
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import { createPinia } from "pinia";
import { flush, mount } from "./auditoria3-helpers";

const bulk = vi.hoisted(() => ({ sync: vi.fn(async () => null), update: [] as ((value: unknown) => void)[] }));
vi.mock("vue-router", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));
vi.mock("@/modules/admin/components/ui/bulk-form-shell.vue", () => ({
  default: { emits: ["submit"], setup: (_: unknown, { slots, emit }: any) => () => h("div", [slots.default?.(), h("button", { id: "save", onClick: () => emit("submit") })]) },
}));
vi.mock("@/modules/admin/components/ui/bulk-course-card.vue", () => ({
  default: { setup: (_: unknown, { slots }: any) => () => h("div", slots.default?.()) },
}));
vi.mock("@/modules/admin/components/ui/mode-toggle.vue", () => ({ default: { render: () => null } }));
vi.mock("@/modules/admin/components/ui/form-skeleton.vue", () => ({ default: { render: () => null } }));
vi.mock("@/modules/admin/components/ui/bulk-load-error.vue", () => ({ default: { render: () => null } }));
vi.mock("@/shared/stores/useToastStore", () => ({ useToastStore: () => ({ showToastSuccess: vi.fn() }) }));
vi.mock("@/shared/components", () => ({
  HeroCore: { render: () => null },
  InputTextCore: { render: () => null },
  InputNumberCore: defineComponent({
    emits: ["update:modelValue"],
    setup: (_, { emit }) => {
      bulk.update.push((value) => emit("update:modelValue", value));
      return () => null;
    },
  }),
  SelectCore: defineComponent({
    props: ["service"],
    emits: ["update:modelValue"],
    setup: (props, { emit }) => {
      void (props.service as () => Promise<unknown>)().then(() => emit("update:modelValue", 1));
      return () => null;
    },
  }),
}));
vi.mock("@/modules/admin/modules/enrollments/modules/enrollments/services/enrollment.service", () => ({
  default: { all: async () => [{ id: 1, studentName: "Alumno", courses: [{ id: 7, offerCourseId: 3, name: "Curso" }] }] },
}));
vi.mock("@/modules/admin/modules/evaluations/modules/course-evaluations/services/course-evaluation.service", () => ({
  default: { all: async () => [{ id: 5, offerCourseId: 3, name: "Parcial", maxScore: 20 }] },
}));
vi.mock("@/modules/admin/modules/evaluations/modules/student-evaluations/services/student-evaluation.service", () => ({
  default: { bulkSync: bulk.sync },
}));

const originalTz = process.env.TZ;
beforeAll(() => (process.env.TZ = "America/Lima"));
afterAll(() => (process.env.TZ = originalTz));

describe("N-02: notas en bloque sin comentario", () => {
  it("no envía `feedback`, para no borrar el guardado", async () => {
    const { default: Page } = await import("@/modules/admin/modules/evaluations/modules/student-evaluations/pages/create-bulk.vue");
    const { root, unmount } = mount(Page, { mode: "bulk" }, (app) => app.use(createPinia()));
    await flush();
    bulk.update[0]!(18);
    await flush();
    root.querySelector<HTMLButtonElement>("#save")!.click();
    await flush();

    expect(bulk.sync.mock.calls[0]).toEqual([[{ enrollment_course_id: 7, course_evaluation_id: 5, score: 18 }]]);
    unmount();
  });
});

describe("N-01: filtros sobre columnas de instante", () => {
  it("el rango de días va como inicio y fin del día local en UTC", async () => {
    const { instantRangeFilter, dateRangeFilter } = await import("@/modules/admin/utils/column-filters");
    const { serializeDayRange, parseDayRange } = await import("@/shared/components/core/datepicker/utils");

    expect(instantRangeFilter("created_at").filterConfig?.datepickerProps?.utcDayRange).toBe(true);
    expect(dateRangeFilter("session_date").filterConfig?.datepickerProps?.utcDayRange).toBeUndefined();

    const value = serializeDayRange([new Date(2026, 11, 15), new Date(2026, 11, 15, 8, 30)]);
    expect(value).toEqual(["2026-12-15 05:00:00", "2026-12-16 04:59:59"]);
    // Al reabrir el filtro se ven los mismos días.
    expect(parseDayRange(value).map((d) => d!.getDate())).toEqual([15, 15]);
    expect(serializeDayRange([new Date(2026, 11, 15), null])).toEqual(["2026-12-15 05:00:00", null]);
  });
});
