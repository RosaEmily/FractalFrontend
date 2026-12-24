/* eslint-disable @typescript-eslint/no-explicit-any -- dobles de prueba */
// QA del panel: rango de un solo día, calendario que se cierra y acciones sueltas en móvil.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { h } from "vue";
import { flush, mount } from "./auditoria3-helpers";
import { primeToApiFilters } from "@/shared/components/ui/grid/utils/format";

const picker = vi.hoisted(() => ({ attrs: null as null | Record<string, unknown> }));
vi.mock("primevue", async (original) => ({
  ...(await original<typeof import("primevue")>()),
  DatePicker: {
    inheritAttrs: false,
    setup: (_: unknown, { attrs }: any) => {
      picker.attrs = attrs;
      return () => h("input");
    },
  },
}));

const originalTz = process.env.TZ;
const between = (value: unknown) => ({ date: { value, matchMode: "between" } });

describe("rango de fechas con un solo día", () => {
  beforeAll(() => (process.env.TZ = "America/Lima"));
  afterAll(() => (process.env.TZ = originalTz));

  it("una fecha sola repite el día", () => {
    expect(primeToApiFilters(between(["2026-12-07", null])).date.value).toEqual(["2026-12-07", "2026-12-07"]);
  });

  it("con hora cubre el día completo del navegador", () => {
    expect(primeToApiFilters(between(["2026-12-07 05:00:00", null])).date.value).toEqual([
      "2026-12-07 05:00:00",
      "2026-12-08 04:59:59",
    ]);
  });

  it("un rango completo no cambia", () => {
    expect(primeToApiFilters(between(["2026-12-01", "2026-12-07"])).date.value).toEqual(["2026-12-01", "2026-12-07"]);
  });

  it("el calendario de rango se cierra al completarlo", async () => {
    const { default: DatePickerCore } = await import("@/shared/components/core/datepicker/index.vue");
    const range = mount(DatePickerCore, { selectionMode: "range" });
    expect(picker.attrs?.hideOnRangeSelection).toBe(true);
    range.unmount();
    const single = mount(DatePickerCore);
    expect(picker.attrs?.hideOnRangeSelection).toBe(false);
    single.unmount();
  });
});

describe("columna de acciones en pantallas angostas", () => {
  it.each([
    [true, 0],
    [false, 1],
  ])("angosta=%s deja %i celdas de cabecera fijas", async (narrow, frozen) => {
    window.matchMedia = (() => ({ matches: narrow, addEventListener() {}, removeEventListener() {} })) as never;
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    const { default: Grid } = await import("@/shared/components/ui/grid/index.vue");
    const { default: PrimeVue } = await import("primevue/config");
    const { default: Toast } = await import("primevue/toastservice");
    const { createPinia } = await import("pinia");
    const { root, unmount } = mount(
      Grid,
      { columns: [{ field: "name", header: "Nombre" }, { field: "actions", header: "Acciones" }], data: [{ id: 1 }] },
      (app) => app.use(PrimeVue).use(Toast).use(createPinia()),
    );
    await flush();

    expect(root.querySelectorAll("th.p-datatable-frozen-column")).toHaveLength(frozen);
    unmount();
  });
});
