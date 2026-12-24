/* eslint-disable @typescript-eslint/no-explicit-any -- dobles de prueba */
// F-07: el rango del panel debe cubrir completo el último día (hora del navegador).
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { h } from "vue";
import { mount } from "./auditoria3-helpers";

const picker = vi.hoisted(() => ({ update: null as null | ((value: unknown) => void) }));
vi.mock("primevue", async (original) => ({
  ...(await original<typeof import("primevue")>()),
  DatePicker: {
    inheritAttrs: false,
    setup: (_: unknown, { attrs }: any) => {
      picker.update = attrs["onUpdate:modelValue"];
      return () => h("input");
    },
  },
}));

const originalTz = process.env.TZ;

describe("F-07: filtro por rango de fechas", () => {
  beforeAll(() => (process.env.TZ = "America/Lima"));
  afterAll(() => (process.env.TZ = originalTz));

  it("elegir del 1 al 15 incluye todo el día 15", async () => {
    const { buildUpdatedAtColumn } = await import("@/modules/admin/components/Section/list/columns");
    const { default: DatePickerCore } = await import("@/shared/components/core/datepicker/index.vue");
    let value: string[] = [];
    const { unmount } = mount(DatePickerCore, {
      ...(buildUpdatedAtColumn().filterConfig as any).datepickerProps,
      "onUpdate:modelValue": (v: string[]) => (value = v),
    });

    picker.update!([new Date(2026, 11, 1), new Date(2026, 11, 15)]);

    // Cadena exacta en UTC: `Date.parse` leería una hora local sin convertir como válida.
    expect(value).toEqual(["2026-12-01 05:00:00", "2026-12-16 04:59:59"]);
    unmount();
  });
});
