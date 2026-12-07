import { describe, expect, it } from "vitest";

import { OfferPlanAdapter } from "../src/modules/admin/modules/catalog/modules/offers/adapters/offer-plan.adapter";
import {
  classStartProblemOf,
  courseProblemsOf,
  serverErrorsOf,
} from "../src/modules/admin/modules/catalog/modules/offers/utils/server-problems";
import type { OfferCourseItem } from "../src/modules/admin/modules/catalog/modules/offers/models/offer.model";

const item = (patch: Partial<OfferCourseItem> = {}): OfferCourseItem => ({
  courseId: 1,
  name: "BIM",
  teacherId: "123",
  startDate: "2026-11-03",
  endDate: "2026-11-30",
  meetLink: null,
  schedules: [
    { dayOfWeek: "tuesday", startTime: "19:00:00", endTime: "21:00:00", durationMin: 120 },
  ],
  durationValue: 4,
  durationUnit: "weeks",
  ...patch,
});

describe("OfferPlanAdapter.body", () => {
  it("envía lo escrito y pide cascada o solo resumen según keepDates", () => {
    const body = OfferPlanAdapter.body([item()], {
      classStart: "2026-11-03",
      sequential: true,
      daysBefore: 21,
      keepDates: false,
    });

    expect(body).toMatchObject({ class_start: "2026-11-03", sequential: true, days_before: 21 });
    expect(body.courses[0]).toMatchObject({
      name: "BIM",
      duration_value: 4,
      duration_unit: "weeks",
      keep_dates: false,
      schedules: [{ day_of_week: "tuesday", start_time: "19:00:00", duration_min: 120 }],
    });
  });
});

describe("OfferPlanAdapter.one", () => {
  it("pasa a camelCase y recorta la hora de las fechas", () => {
    const plan = OfferPlanAdapter.one({
      courses: [{ start_date: "2026-11-03 00:00:00", end_date: null }],
      enrollment: {
        start: "2026-10-13",
        end: "2026-11-02",
        start_date: "2026-10-13 00:00:00",
        end_date: "2026-11-02 23:59:59",
      },
      summary: {
        total_classes: 4,
        weekly_hours: 2,
        weeks: 4,
        days: 27,
        first_class: "2026-11-03",
        last_class: "2026-11-30",
        courses: [
          { classes: 4, weekly_minutes: 120, weeks: 4, left_pct: 0, width_pct: 100, warnings: ["x"], conflict: true },
        ],
      },
    });

    expect(plan.dates[0]).toEqual({ startDate: "2026-11-03", endDate: null });
    expect(plan.enrollment?.endDate).toBe("2026-11-02 23:59:59");
    expect(plan.courses[0]).toMatchObject({ widthPct: 100, conflict: true, warnings: ["x"] });
    expect(plan.totalClasses).toBe(4);
  });
});

describe("server-problems", () => {
  const error = {
    details: {
      enrollment_end_date: ["La matrícula debe cerrar antes."],
      "courses.1.start_date": ["Curso 2: empieza antes de que termine el curso anterior."],
      "courses.0.schedules.1": ["Curso 1 · horario 2: se pisa con otro horario del mismo día."],
    },
  };

  it("separa los mensajes de cursos y el del inicio", () => {
    const errors = serverErrorsOf(error);
    expect(courseProblemsOf(errors)).toHaveLength(2);
    expect(classStartProblemOf(errors)).toContain("empieza antes");
  });

  it("ignora errores sin detalle por campo", () => {
    expect(serverErrorsOf(new Error("x"))).toEqual({});
    expect(serverErrorsOf({ details: ["a"] })).toEqual({});
    expect(classStartProblemOf({})).toBeNull();
  });
});
