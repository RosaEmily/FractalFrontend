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
  /** El curso tal como llega a la pantalla, con el horario ya en la zona del navegador. */
  const render = async (tz: string, course: Record<string, unknown>) => {
    process.env.TZ = tz;
    const { default: Schedule } = await import("@/modules/landing/components/v7/detail/schedule/ClassSchedule.vue");
    const schedules = localizeSchedules((course.schedules ?? []) as (typeof schedule)[]);
    view = mount(Schedule, { course: { ...course, schedules } });
    return view.root;
  };
  const text = (root: HTMLElement, selector: string) =>
    [...root.querySelectorAll(selector)].map((el) => el.textContent!.replace(/\s+/g, " ").trim());
  /* 2026-09-01 es martes en Lima; el periodo termina ese mismo día de la semana. */
  const period = { start_date: "2026-09-01 00:00:00", end_date: "2026-09-29", schedules: [schedule] };

  it.each([
    ["America/Lima", "Martes por la noche", "19:00 – 21:00", ["Martes1 set 2026", "Martes29 set 2026"]],
    ["Europe/Madrid", "Miércoles por la mañana", "02:00 – 04:00", ["Miércoles2 set 2026", "Miércoles30 set 2026"]],
  ])("horario y fechas en %s", async (tz, phrase, range, ends) => {
    const root = await render(tz, period);

    expect(text(root, ".hr-say h3")).toEqual([phrase]);
    expect(text(root, ".hr-say p")).toEqual(["1 clase por semana · 2 horas por semana"]);
    expect(text(root, ".hr-cards span")).toEqual([range]);
    expect(text(root, ".hr-period dd").map((d) => d.replace(/\./g, ""))).toEqual(ends);
    expect(text(root, ".hr-mid")).toEqual(["5 semanas · 5 clases previstas"]);
    expect(root.querySelectorAll(".hr-month td.on")).toHaveLength(5);
    expect(root.textContent).not.toMatch(/Lima|UTC|GMT/);
  });

  it("una clase que cruza la medianoche se reparte en dos columnas", async () => {
    const root = await render("Europe/London", { schedules: [{ ...schedule, ends_at: "2026-09-02T06:00:00Z" }] });
    const late = await render("Europe/London", {
      schedules: [{ ...schedule, starts_at: "2026-09-01T22:00:00Z", ends_at: "2026-09-02T00:00:00Z" }],
    });

    expect(root.querySelectorAll(".hr-col i")).toHaveLength(1);
    expect(text(late, ".hr-cards small")).toEqual(["2 horas · termina al día siguiente"]);
    expect(late.querySelectorAll(".hr-col i")).toHaveLength(2);
  });

  it.each([
    ["sin horario ni fechas", { schedules: [] }, "Fechas y horario por confirmar", 0, 0],
    ["sin horario, con fechas", { start_date: "2026-09-01", end_date: "2026-09-29", schedules: [] }, "Horario por confirmar", 2, 0],
    ["sin fechas", { schedules: [schedule] }, "Martes por la noche", 0, 0],
    ["solo inicio", { start_date: "2026-09-01", schedules: [schedule] }, "Martes por la noche", 2, 1],
    ["solo fin", { end_date: "2026-09-29", schedules: [schedule] }, "Martes por la noche", 2, 0],
    ["fin antes del inicio", { start_date: "2026-09-29", end_date: "2026-09-01", schedules: [schedule] }, "Martes por la noche", 0, 0],
  ])("%s", async (_, course, title, boxes, months) => {
    const root = await render("America/Lima", course);

    expect(text(root, ".hr-say h3")).toEqual([title]);
    expect(root.querySelectorAll(".hr-period dd")).toHaveLength(boxes);
    expect(root.querySelectorAll(".hr-month")).toHaveLength(months);
    expect(root.textContent).not.toContain("NaN");
  });

  it.each(["America/Lima", "Europe/Madrid"])("en %s el inicio del curso no cambia de día", async (tz) => {
    process.env.TZ = tz;
    const { default: List } = await import("@/modules/landing/components/v7/detail/CourseList.vue");
    view = mount(List, { offer: { courses: [{ name: "Curso", start_date: "2026-03-01 00:00:00" }] } });

    expect(view.root.textContent).toMatch(/Empieza\s*Domingo\s*1 mar\.? 2026/);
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
