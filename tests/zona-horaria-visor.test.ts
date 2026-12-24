// Las horas de clase (hora de Lima en la API, con su instante UTC) se muestran en la zona del navegador.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { fakeNetwork, mount } from "./auditoria3-helpers";
import { sessionAdapter, agendaAdapter, studentCourseAdapter } from "@/modules/classroom/adapters/classroom.adapter";
import { localizeSchedules } from "@/modules/landing/adapters/schedule.adapter";
import { localizeNotification, localizeTeacherSessions } from "@/modules/classroom/utils/viewer-classroom";
import { OfferAdapter } from "@/modules/admin/modules/catalog/modules/offers/adapters/offer.adapter";
import { classTodayAdapter } from "@/modules/admin/modules/home/adapters/dashboard.adapter";
import { endMinutes } from "@/modules/classroom/utils/agenda-layout";
import { formatMoment, limaToViewer, viewerDay, viewerSchedule, viewerSlot, viewerToLima, viewerZoneName, weeklyToLima } from "@/shared/utils/viewer-time";

vi.mock("vue-router", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ query: {}, params: {} }),
}));

fakeNetwork(() => ({ data: null }));

const originalTz = process.env.TZ;
const inZone = (tz: string, now = "2026-08-31T15:00:00Z") => {
  process.env.TZ = tz;
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(now));
};

let view: { root: HTMLElement; unmount: () => void } | undefined;
afterEach(() => {
  view?.unmount();
  view = undefined;
  vi.useRealTimers();
});
afterAll(() => (process.env.TZ = originalTz));
beforeAll(() => vi.spyOn(console, "error").mockImplementation(() => {}));

// Martes 1 set, 19:00–21:00 de Lima: el inicio es medianoche UTC exacta.
const startsAt = "2026-09-02T00:00:00Z";
const endsAt = "2026-09-02T02:00:00Z";

const rawSession = {
  id: 1,
  schedule_id: 1,
  enrollment_course_id: 1,
  session_date: "2026-09-01",
  start_time: "19:00:00",
  end_time: "21:00:00",
  starts_at: startsAt,
  ends_at: endsAt,
  day_of_week: "tuesday",
  name: "Sesión 1",
  topic: null,
  meet_link: null,
  status: 0,
  is_done: false,
  attended: null,
  attended_name: null,
  attended_at: null,
  course_name: "Curso",
  offer_name: "Programa",
  offer_prefix: "P",
};

const zones = [
  { tz: "America/Lima", date: "2026-09-01", start: "19:00", end: "21:00", day: "Martes", key: "tuesday" },
  { tz: "America/Mexico_City", date: "2026-09-01", start: "18:00", end: "20:00", day: "Martes", key: "tuesday" },
  { tz: "America/Argentina/Buenos_Aires", date: "2026-09-01", start: "21:00", end: "23:00", day: "Martes", key: "tuesday" },
  { tz: "Europe/Madrid", date: "2026-09-02", start: "02:00", end: "04:00", day: "Miércoles", key: "wednesday" },
];

describe.each(zones)("en $tz", ({ tz, date, start, end, day, key }) => {
  it("la clase se ve con su día y horas locales", () => {
    inZone(tz);

    expect(sessionAdapter(rawSession)).toMatchObject({ date, startTime: start, endTime: end });
  });

  it("la agenda se agrupa por el día de quien mira", () => {
    inZone(tz);
    const agenda = agendaAdapter({
      items: [rawSession],
      by_day: { "2026-09-01": [rawSession] },
      upcoming_by_month: [{ month: "2026-09", sessions: [rawSession] }],
    });

    expect(Object.keys(agenda.byDay)).toEqual([date]);
    expect(agenda.upcomingByMonth.map((group) => group.month)).toEqual(["2026-09"]);
  });

  it("el horario semanal del aula cambia de día cuando corresponde", () => {
    inZone(tz);
    const course = studentCourseAdapter.one({
      schedules: [
        { id: 1, day_of_week: "tuesday", start_time: "19:00:00", end_time: "21:00:00", starts_at: startsAt, ends_at: endsAt },
      ],
    } as never);

    expect(course.schedules[0]).toMatchObject({ dayOfWeek: key, startTime: start, endTime: end });
    expect(course.scheduleText).toBe(`${day} ${start}–${end}`);
  });

  it("el horario del sitio público también", () => {
    inZone(tz);
    const [schedule] = localizeSchedules([
      { day: "Martes", start_time: "19:00:00", end_time: "21:00:00", starts_at: startsAt, ends_at: endsAt },
    ]);

    expect(schedule!.day).toBe(day);
    expect(schedule!.start_time.slice(0, 5)).toBe(start);
    expect(schedule!.end_time.slice(0, 5)).toBe(end);
  });

  it("el inicio del panel muestra la hora local", () => {
    inZone(tz, "2026-09-01T15:00:00Z");
    const row = classTodayAdapter.one({
      id: 1,
      start_time: "19:00:00",
      end_time: "21:00:00",
      starts_at: startsAt,
      ends_at: endsAt,
    } as never);

    expect(row.startTime!.slice(0, 5)).toBe(start);
    expect(row.otherDay).toBe(date === "2026-09-01" ? undefined : "02/09");
  });
});

describe("fechas y momentos", () => {
  it.each(zones)("una fecha sin hora no se mueve en $tz", ({ tz }) => {
    inZone(tz);
    const slot = viewerSlot(null, null, { date: "2026-09-01", startTime: null, endTime: null });

    expect(slot.date).toBe("2026-09-01");
  });

  const fmt = (day: string) => day.slice(0, 10);
  // Cierre guardado: 30 set 23:59:59 de Lima.
  it.each([
    ["America/Lima", "2026-09-30"],
    ["America/Mexico_City", "2026-09-30, 22:59"],
    ["America/Argentina/Buenos_Aires", "2026-10-01, 01:59"],
    ["Europe/Madrid", "2026-10-01, 06:59"],
  ])("el cierre de matrícula en %s", (tz, expected) => {
    inZone(tz);

    expect(formatMoment("2026-10-01T04:59:59Z", "2026-09-30 23:59:59", fmt)).toBe(expected);
  });

  it("sin instante (API anterior) se conserva el valor de Lima", () => {
    inZone("Europe/Madrid");

    expect(formatMoment(undefined, "2026-09-30 23:59:59", fmt)).toBe("2026-09-30");
    expect(sessionAdapter({ ...rawSession, starts_at: undefined, ends_at: undefined }))
      .toMatchObject({ date: "2026-09-01", startTime: "19:00", endTime: "21:00" });
  });

  it("el rango de matrícula del listado de programas", () => {
    inZone("Europe/Madrid");
    const offer = OfferAdapter.one({
      enrollment_start_date: "2026-09-01 00:00:00",
      enrollment_end_date: "2026-09-30 23:59:59",
      enrollment_starts_at: "2026-09-01T05:00:00Z",
      enrollment_ends_at: "2026-10-01T04:59:59Z",
    } as never);

    expect(offer.enrollmentRange).toBe("01/09/2026, 07:00 – 01/10/2026, 06:59");
  });

  it("Madrid en invierno usa su horario de invierno", () => {
    inZone("Europe/Madrid");

    expect(viewerDay("2026-12-02T00:00:00Z")).toBe("2026-12-02");
    expect(viewerSlot("2026-12-02T00:00:00Z", null, { date: "", startTime: null, endTime: null }).startTime).toBe("01:00");
    expect(viewerZoneName("2026-12-02T00:00:00Z")).toBe("GMT+1");
    expect(viewerZoneName(startsAt)).toBe("GMT+2");
  });

  it("una clase que cruza la medianoche local llega hasta las 24:00 en la rejilla", () => {
    expect(endMinutes({ startTime: "22:00", endTime: "00:00" } as never)).toBe(1440);
    expect(endMinutes({ startTime: "19:00", endTime: "21:00" } as never)).toBe(1260);
  });
});

describe("docente", () => {
  const session = {
    ...rawSession,
    offer_course_id: 1,
    is_today: false,
    label: "MARTES",
    list_state: "pending" as const,
  };
  const data = {
    items: [session],
    summary: {
      today: "2026-09-01",
      total: 1,
      done: 0,
      next: session,
      upcoming: [session],
      week_count: 1,
      week_days: ["mar"],
      week_starts_at: [startsAt],
    },
  } as never;

  it("en Madrid cambian día y rótulos, y conserva el día de Lima", () => {
    inZone("Europe/Madrid", "2026-09-01T23:00:00Z"); // 2 set, 01:00 en Madrid
    const { items, summary } = localizeTeacherSessions(data)!;

    expect(items[0]).toMatchObject({
      session_date: "2026-09-02",
      lima_date: "2026-09-01",
      start_time: "02:00",
      label: "HOY",
      list_state: "today",
    });
    expect(summary.today).toBe("2026-09-02");
    expect(summary.week_days).toEqual(["mié"]);
  });

  it("en Lima queda como lo manda la API", () => {
    inZone("America/Lima");

    expect(localizeTeacherSessions(data)).toEqual(data);
  });

  it.each([
    ["America/Mexico_City", "18:00"],
    ["America/Argentina/Buenos_Aires", "21:00"],
  ])("en %s convierte las horas", (tz, time) => {
    inZone(tz);

    expect(localizeTeacherSessions(data)!.items[0]).toMatchObject({ session_date: "2026-09-01", start_time: time });
  });
});

describe("avisos", () => {
  const notification = {
    type: "session_tomorrow",
    title: "Clase mañana: Curso · Sesión 1",
    body: "Martes 1 de setiembre, 19:00–21:00 (hora de Lima). 3 alumnos matriculados.",
    body_template: "{when}. 3 alumnos matriculados.",
    at: "2026-09-01",
    starts_at: startsAt,
    ends_at: endsAt,
  } as never;

  it("en Lima queda igual", () => {
    inZone("America/Lima");

    expect(localizeNotification(notification)).toBe(notification);
  });

  it.each([
    ["America/Mexico_City", "Martes 1 de setiembre, 18:00–20:00"],
    ["America/Argentina/Buenos_Aires", "Martes 1 de setiembre, 21:00–23:00"],
    ["Europe/Madrid", "Miércoles 2 de setiembre, 02:00–04:00"],
  ])("en %s se escribe con la hora local", (tz, when) => {
    inZone(tz);

    expect(localizeNotification(notification).body).toBe(`${when}. 3 alumnos matriculados.`);
  });

  it("deja de decir «mañana» si para quien mira no lo es", () => {
    inZone("Europe/Madrid"); // 31 ago: la clase cae el 2 set

    expect(localizeNotification(notification).title).toBe("Próxima clase: Curso · Sesión 1");
  });
});

describe("pantallas", () => {
  it.each([
    ["America/Lima", "LIMA UTC-5", "Mar", "19:00 – 21:00"],
    ["Europe/Madrid", "TU HORA LOCAL (GMT+2)", "Mié", "02:00 – 04:00"],
  ])("horario público en %s", async (tz, label, day, range) => {
    inZone(tz);
    const { default: Section } = await import("@/modules/landing/components/program-detail/ProgramScheduleSection.vue");
    const schedules = localizeSchedules([
      { day: "Martes", start_time: "19:00:00", end_time: "21:00:00", starts_at: startsAt, ends_at: endsAt },
    ]);
    view = mount(Section, { offer: { courses: [{ schedules }] } });

    expect(view.root.textContent).toContain(label);
    expect(view.root.textContent).toContain(day);
    expect(view.root.textContent).toContain(range);
  });

  it("las pastillas de coordinación en Madrid", async () => {
    inZone("Europe/Madrid");
    const { default: Chips } = await import("@/modules/classroom/components/coordinator/schedule-chips.vue");
    view = mount(Chips, {
      schedules: [{ day: "Martes", start: "19:00", end: "21:00", starts_at: startsAt, ends_at: endsAt }],
    });

    expect(view.root.textContent).toMatch(/Miércoles\s*02:00–04:00/);
  });
});

describe("panel: hora de quien mira ↔ hora de Lima", () => {
  afterAll(() => {
    process.env.TZ = originalTz;
  });

  const slot = { dayOfWeek: "monday", startTime: "19:00:00", endTime: "22:00:00" };

  it("en Lima no cambia nada", () => {
    process.env.TZ = "America/Lima";
    expect(limaToViewer("2030-01-07", "19:00:00")).toEqual({ date: "2030-01-07", time: "19:00:00" });
    expect(viewerToLima("2030-01-07", "19:00:00")).toEqual({ date: "2030-01-07", time: "19:00:00" });
    expect(viewerSchedule(slot)).toEqual({ day: "monday", startTime: "19:00", endTime: "22:00" });
  });

  it("en Madrid cambia de día y la vuelta recupera el valor de Lima", () => {
    process.env.TZ = "Europe/Madrid";
    expect(limaToViewer("2030-01-07", "19:00:00")).toEqual({ date: "2030-01-08", time: "01:00:00" });
    expect(viewerToLima("2030-01-08", "01:00:00")).toEqual({ date: "2030-01-07", time: "19:00:00" });
    expect(viewerSchedule(slot)).toEqual({ day: "tuesday", startTime: "01:00", endTime: "04:00" });
    expect(weeklyToLima("tuesday", "01:00:00")).toEqual({ day: "monday", time: "19:00:00" });
  });
});
