// Detalle v7: horas en la zona del navegador sin rótulos, fechas de curso y 404 distinto de error.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { fakeNetwork, mount } from "../../auditoria3-helpers";
import { localizeSchedules } from "@/modules/landing/adapters/schedule.adapter";

let reply = 404;
fakeNetwork(() => ({ status: reply }));

const originalTz = process.env.TZ;
let view: { root: HTMLElement; unmount: () => void } | undefined;
afterEach(() => {
  view?.unmount();
  view = undefined;
});
afterAll(() => (process.env.TZ = originalTz));
beforeAll(() => vi.spyOn(console, "error").mockImplementation(() => {}));

const schedule = {
  day: "Martes",
  start_time: "19:00:00",
  end_time: "21:00:00",
  starts_at: "2026-09-02T00:00:00Z",
  ends_at: "2026-09-02T02:00:00Z",
};

describe("detalle v7", () => {
  it.each([
    ["America/Lima", "Mar", "Martes", "19:00 – 21:00"],
    ["Europe/Madrid", "Mié", "Miércoles", "02:00 – 04:00"],
  ])("horario en %s", async (tz, short, day, range) => {
    process.env.TZ = tz;
    const { default: Section } = await import("@/modules/landing/components/v7/detail/ScheduleSection.vue");
    view = mount(Section, { offer: { courses: [{ schedules: localizeSchedules([schedule]) }] } });

    expect(view.root.querySelector(".dt-week button")!.textContent).toBe(short);
    expect(view.root.querySelector(".dt-times b")!.textContent).toBe(day);
    expect(view.root.textContent).toContain(range);
    expect(view.root.textContent).toContain("2 horas");
    expect(view.root.textContent).not.toMatch(/Lima|UTC|GMT/);
  });

  it.each(["America/Lima", "Europe/Madrid"])("en %s el inicio del curso no cambia de día", async (tz) => {
    process.env.TZ = tz;
    const { default: List } = await import("@/modules/landing/components/v7/detail/CourseList.vue");
    view = mount(List, { offer: { courses: [{ name: "Curso", start_date: "2026-03-01 00:00:00" }] } });

    expect(view.root.textContent).toMatch(/Empieza\s*1 mar\.? 2026/);
  });

  it.each([
    [404, true],
    [400, false],
  ])("un %i se distingue como «no existe»: %s", async (status, notFound) => {
    reply = status;
    setActivePinia(createPinia());
    const { useOfferDetailStore } = await import("@/modules/landing/stores/useOfferDetailStore");
    const store = useOfferDetailStore();
    await store.fetch(1);

    expect(store.notFound).toBe(notFound);
    expect(store.error).toBeTruthy();
  });
});
