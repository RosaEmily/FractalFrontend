// F-04 y F-05: las fechas y horas mostradas siguen la zona del navegador (decisión del dueño).
// F-06: inicio de curso con el formato real de la API (columna DATETIME).
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { fakeNetwork, flush, host, mount } from "./auditoria3-helpers";

vi.mock("vue-router", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ query: {}, params: {} }),
}));

fakeNetwork(() => ({ data: { items: [], byDay: {}, upcomingByMonth: [] } }));

const originalTz = process.env.TZ;
const inZone = (tz: string, now?: string) => {
  process.env.TZ = tz;
  if (now) {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(now));
  }
};

let view: { root: HTMLElement; unmount: () => void } | undefined;
afterEach(() => {
  view?.unmount();
  view = undefined;
  vi.useRealTimers();
});
afterAll(() => (process.env.TZ = originalTz));
beforeAll(() => vi.spyOn(console, "error").mockImplementation(() => {}));

describe("F-04: «hoy» y fechas de avisos en la zona del navegador", () => {
  it("la agenda en Madrid a las 03:00 marca como hoy el 24, no el 23 de Lima", async () => {
    inZone("Europe/Madrid", "2026-12-24T02:00:00Z");
    const { useStudentAgenda } = await import("@/modules/classroom/composables/useStudentAgenda");
    const { result, ...rest } = host(() => useStudentAgenda());
    view = rest;

    expect(result.today).toBe("2026-12-24");
  });

  it("un aviso de anoche (21:00 en Lima, 02:00 UTC) dice «Ayer», no «Hoy»", async () => {
    inZone("America/Lima", "2026-12-24T15:00:00Z");
    vi.resetModules();
    const { default: Item } = await import("@/modules/classroom/components/notification/notification-item.vue");
    view = mount(Item, {
      marking: null,
      notification: { title: "Nota", at: "2026-12-24T02:00:00.000000Z", read: true, tone: "success" },
    });

    expect(view.root.querySelector("time")!.textContent!.trim()).toBe("Ayer");
  });

  it("una fecha sin hora no cambia de día en Lima", async () => {
    inZone("America/Lima", "2026-12-24T15:00:00Z");
    vi.resetModules();
    const { default: Item } = await import("@/modules/classroom/components/notification/notification-item.vue");
    view = mount(Item, {
      marking: null,
      notification: { title: "Clase", at: "2026-12-24", read: true, tone: "info" },
    });

    expect(view.root.querySelector("time")!.textContent!.trim()).toBe("Hoy");
  });
});

describe("F-05: hora de ingreso (ISO con desfase)", () => {
  // 19:05 de Lima = 01:05 del día siguiente en Madrid.
  const attendedAt = "2026-12-23T19:05:00-05:00";

  it("la tarjeta del alumno muestra la hora del navegador", async () => {
    inZone("Europe/Madrid");
    const { default: Card } = await import("@/modules/classroom/components/session-detail/session-taught-card.vue");
    view = mount(Card, { session: { attendedAt, attendedLabel: "Presente", attendedTone: "success" } });
    await flush();

    expect(view.root.textContent).toMatch(/24 dic 2026\s+A LAS\s+01:05/);
  });

  it("la tabla del docente muestra la hora del navegador", async () => {
    inZone("Europe/Madrid");
    const { entryTime } = await import("@/modules/classroom/components/teacher-sessions/attendance");

    expect(entryTime({ attended: 1, attended_at: attendedAt, late_minutes: null } as never)).toBe("01:05");
  });

  it("prefiere `attended_at_iso` y, sin él, muestra la hora como llega", async () => {
    inZone("Europe/Madrid");
    const { entryTime } = await import("@/modules/classroom/components/teacher-sessions/attendance");
    const base = { attended: 1, attended_at: "2026-12-23 19:05:00", late_minutes: null };

    expect(entryTime({ ...base, attended_at_iso: attendedAt } as never)).toBe("01:05");
    expect(entryTime({ ...base, attended_at_iso: null } as never)).toBe("19:05");
  });
});

describe("F-06: inicio de curso con el valor que envía la API (`Y-m-d H:i:s`)", () => {
  it.each(["America/Lima", "Europe/Madrid"])("en %s muestra el mismo día", async (tz) => {
    inZone(tz);
    const { default: Section } = await import("@/modules/landing/components/program-detail/ProgramCoursesSection.vue");
    view = mount(Section, { offer: { courses: [{ name: "Curso", start_date: "2026-03-01 00:00:00" }] } });

    expect(view.root.textContent).toMatch(/0?1[\s-]MAR/);
  });
});
