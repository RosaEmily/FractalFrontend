/* eslint-disable @typescript-eslint/no-explicit-any -- dobles de prueba */
// F-09 (notas sin guardar), F-11 (reversión de asistencia) y F-12 (buscador N+1).
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createPinia } from "pinia";
import ToastService from "primevue/toastservice";
import { flush, host } from "./auditoria3-helpers";

const guards = vi.hoisted(() => ({ leave: null as null | ((to: unknown) => unknown) }));
const confirm = vi.hoisted(() => ({ show: vi.fn() }));
vi.mock("@/shared/stores/useConfirmStore", () => ({ useConfirmStore: () => ({ showConfirm: confirm.show }) }));
vi.mock("vue-router", () => ({
  useRoute: () => ({ query: {}, params: {} }),
  useRouter: () => ({ push: vi.fn() }),
  onBeforeRouteLeave: (guard: (to: unknown) => unknown) => (guards.leave = guard),
  onBeforeRouteUpdate: vi.fn(),
}));

const api = vi.hoisted(() => ({
  coursesOverview: vi.fn(), courses: vi.fn(), sessions: vi.fn(), gradebook: vi.fn(),
  roster: vi.fn(), saveAttendance: vi.fn(), evaluations: vi.fn(), evaluationTypes: vi.fn(),
}));
vi.mock("@/modules/classroom/services/teacher.service", () => ({ default: api }));
vi.mock("@/modules/classroom/services/student.service", () => ({ default: {} }));
vi.mock("@/modules/classroom/services/coordinator.service", () => ({ default: {} }));

// Los servicios ya devuelven el `data` de la respuesta.
const ok = <T>(data: T) => Promise.resolve(data);
const withPinia = (app: any) => app.use(createPinia()).use(ToastService);

beforeAll(async () => {
  const { setSessionUser } = await import("@/shared/utils/session");
  setSessionUser("classroom", JSON.stringify({ id: 3, roles: ["TEACHER"] }), new Date(Date.now() + 3_600_000));
});
beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset());
  api.coursesOverview.mockReturnValue(ok({ items: [], groups: [] }));
  api.gradebook.mockReturnValue(ok(null));
  confirm.show.mockReset();
});

describe("F-09: notas escritas y sin guardar", () => {
  it("recargar o cerrar la pestaña pide confirmación", async () => {
    const { useGrading } = await import("@/modules/classroom/composables/useGrading");
    const { result, unmount } = host(() => useGrading(), withPinia);
    await flush();
    result.onEdit(10, 1, 18);

    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    unmount();
  });

  const grading = async () => {
    const { useGrading } = await import("@/modules/classroom/composables/useGrading");
    const view = host(() => useGrading(), withPinia);
    await flush();
    view.result.selectedCourse.value = 1;
    await flush();
    return view;
  };

  it("sin ediciones no bloquea la recarga, la salida ni el cambio de curso", async () => {
    const { result, unmount } = await grading();

    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(await guards.leave!({ name: "classroom-home" })).toBe(true);

    result.selectedCourse.value = 2;
    await flush();
    expect(result.selectedCourse.value).toBe(2);
    expect(confirm.show).not.toHaveBeenCalled();
    unmount();
  });

  it("con ediciones, cambiar de curso pide confirmación y solo cambia si se acepta", async () => {
    const { result, unmount } = await grading();
    result.onEdit(10, 1, 18);

    result.selectedCourse.value = 2;
    await flush();
    expect(confirm.show).toHaveBeenCalledTimes(1);
    expect(result.selectedCourse.value).toBe(1);
    confirm.show.mock.calls[0]![0].reject();
    await flush();
    expect(result.selectedCourse.value).toBe(1);
    expect(result.edits.value).toEqual({ "10:1": 18 });

    result.selectedCourse.value = 2;
    await flush();
    confirm.show.mock.calls[1]![0].accept();
    await flush();
    expect(result.selectedCourse.value).toBe(2);
    expect(result.edits.value).toEqual({});
    unmount();
  });

  it("con ediciones, salir de la pantalla pide confirmación", async () => {
    const { result, unmount } = await grading();
    result.onEdit(10, 1, 18);

    const leaving = guards.leave!({ name: "classroom-home" }) as Promise<boolean>;
    confirm.show.mock.calls[0]![0].reject();

    expect(await leaving).toBe(false);
    unmount();
  });
});

describe("F-09: cuadro de evaluación", () => {
  it("cambiar de curso pide confirmación solo si hay cambios", async () => {
    api.evaluationTypes.mockReturnValue(ok([]));
    api.evaluations.mockReturnValue(ok({
      evaluations: [{ id: 1, name: "Parcial", evaluation_type_id: 1, weight: "100", max_score: "20", graded_count: 0 }],
      passing_score: 13, is_custom: false, inherited_passing_score: 13,
      totals: { weight_target: 100, weight_tolerance: 0 },
    }));
    const { useEvaluationsBoard } = await import("@/modules/classroom/composables/useEvaluationsBoard");
    const { result, unmount } = host(() => useEvaluationsBoard(), withPinia);
    await flush();
    result.selectedCourse.value = 1;
    await flush();
    result.selectedCourse.value = 2;
    await flush();
    expect(confirm.show).not.toHaveBeenCalled();

    result.rows.value[0]!.name = "Final";
    result.selectedCourse.value = 3;
    await flush();
    expect(confirm.show).toHaveBeenCalledTimes(1);
    expect(result.selectedCourse.value).toBe(2);
    unmount();
  });
});

describe("F-11: fallo al guardar asistencia tras cambiar de clase", () => {
  it("no escribe las marcas de la clase A sobre la clase B", async () => {
    const roster = (attended: number) => ok({ students: [{ enrollment_course_id: 10, attended }], marked_count: 1 });
    api.roster.mockImplementation((id: number) => roster(id === 1 ? 2 : 0));
    let fail!: (e: Error) => void;
    api.saveAttendance.mockReturnValue(new Promise((_, reject) => (fail = reject)));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { useTeacherSessions } = await import("@/modules/classroom/composables/useTeacherSessions");
    const { result, unmount } = host(() => useTeacherSessions(), withPinia);
    await flush();
    result.sessions.value = [{ id: 1, status: 0 }, { id: 2, status: 0 }] as never;
    result.selectedSession.value = 1;
    await flush();

    result.markOne(10, 1);
    result.selectedSession.value = 2;
    await flush();
    fail(new Error("red"));
    await flush();

    expect(result.marks.value[10]).toBe(0);
    unmount();
  });

  it("sin cambiar de clase, el fallo sí revierte la marca", async () => {
    api.roster.mockReturnValue(ok({ students: [{ enrollment_course_id: 10, attended: 2 }], marked_count: 1 }));
    api.saveAttendance.mockImplementation(() => Promise.reject(new Error("red")));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { useTeacherSessions } = await import("@/modules/classroom/composables/useTeacherSessions");
    const { result, unmount } = host(() => useTeacherSessions(), withPinia);
    await flush();
    result.sessions.value = [{ id: 1, status: 0 }] as never;
    result.selectedSession.value = 1;
    await flush();

    result.markOne(10, 1);
    await flush();

    expect(result.marks.value[10]).toBe(2);
    unmount();
  });
});

// Solución pendiente de decisión de negocio: quitar la petición recortaría el buscador.
describe.skip("F-12: índice del buscador del docente", () => {
  it("no pide el libro de notas de cada curso", async () => {
    api.courses.mockReturnValue(ok([1, 2, 3, 4].map((id) => ({ id, course_name: `Curso ${id}` }))));
    api.sessions.mockReturnValue(ok({ items: [] }));
    api.gradebook.mockReturnValue(ok({ students: [], evaluations: [] }));
    const { useSearchBox } = await import("@/modules/classroom/composables/useSearchBox");
    const { result, unmount } = host(() => useSearchBox(ref("")), withPinia);

    await result.ensureLoaded();

    expect(api.gradebook).not.toHaveBeenCalled();
    unmount();
  });
});
