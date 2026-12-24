// Alta masiva de clases: la fecha propuesta respeta el rango del curso y el 422 muestra su detalle.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  buildBulkRows,
  describeErrors,
} from "@/modules/admin/modules/enrollments/modules/class-sessions/utils/class-session-bulk";

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-23T12:00:00-05:00"));
});
afterAll(() => vi.useRealTimers());

const course = (startDate: string | null, endDate: string | null) => ({
  courseId: 1,
  name: "Excel",
  teacherId: null,
  startDate,
  endDate,
  meetLink: null,
  schedules: [{ id: 1, dayOfWeek: "monday", startTime: "19:00:00", endTime: "21:00:00" }],
});

const propose = (startDate: string | null, endDate: string | null, dates: string[] = []) =>
  buildBulkRows([course(startDate, endDate)], new Map([[1, { names: [], dates }]]), () => false)[0]?.sessionDate;

describe("alta masiva: fecha propuesta", () => {
  it("curso futuro: parte de su inicio", () => {
    expect(propose("2027-03-08", "2027-05-31")).toBe("2027-03-08");
    expect(propose("2027-03-10", "2027-05-31")).toBe("2027-03-15");
  });

  it("curso en marcha o sin fechas: parte de hoy", () => {
    expect(propose("2026-11-02", "2027-02-01")).toBe("2026-12-28");
    expect(propose(null, null)).toBe("2026-12-28");
  });

  it("clases anteriores al inicio del curso: vuelve al inicio", () => {
    expect(propose("2027-03-08", "2027-05-31", ["2026-12-07"])).toBe("2027-03-08");
    expect(propose("2027-03-08", "2027-05-31", ["2027-03-08"])).toBe("2027-03-15");
  });

  it("no pasa del fin: omite el horario y avisa", () => {
    const omitted: string[] = [];
    const rows = buildBulkRows(
      [course("2027-03-08", "2027-03-15")],
      new Map([[1, { names: [], dates: ["2027-03-15"] }]]),
      () => false,
      (name) => omitted.push(name),
    );

    expect(rows).toEqual([]);
    expect(omitted).toEqual(["Excel"]);
  });
});

describe("alta masiva: detalle del 422", () => {
  it("nombra el curso de cada fila", () => {
    const rows = buildBulkRows([course("2027-03-08", "2027-05-31")], new Map(), () => false);
    const text = describeErrors({ "sessions.0.session_date": ["Fuera del rango."] }, rows);

    expect(text).toMatch(/^Excel \(.+\): Fuera del rango\.$/);
    expect(describeErrors([], rows)).toBe("");
  });
});
