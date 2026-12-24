import { describe, expect, it } from "vitest";
import {
  buildTeacherIndex,
  searchIndex,
} from "@/modules/classroom/components/search/search-index";
import type { TeacherSearchDTO } from "@/modules/classroom/dto/teacher.dto";

const found: TeacherSearchDTO = {
  courses: [],
  sessions: [],
  students: [
    {
      enrollment_course_id: 7,
      offer_course_id: 1,
      full_name: "Ana Pérez",
      document_masked: "****5678",
      course_name: "Curso A",
      offer_name: "Grupo 1",
    },
  ],
  evaluations: [],
};
const MASKED = "****5678";

describe("buscador del docente", () => {
  const index = buildTeacherIndex(found);

  it("muestra el DNI enmascarado y no el completo", () => {
    expect(index[0]?.meta).toContain(MASKED);
    expect(JSON.stringify(index)).not.toContain("12345678");
  });

  it("encuentra al alumno por nombre y por el DNI enmascarado", () => {
    expect(searchIndex(index, "ana")).toHaveLength(1);
    expect(searchIndex(index, "5678")).toHaveLength(1);
  });

  it("distingue el grupo y cada resultado abre su curso y clase", () => {
    const [session, student, evaluation] = buildTeacherIndex({
      ...found,
      sessions: [
        {
          id: 9,
          offer_course_id: 3,
          name: null,
          topic: "Ductos",
          course_name: "Curso B",
          offer_name: "Grupo 2",
          session_date: "2030-01-07",
          start_time: null,
          end_time: null,
        },
      ],
      evaluations: [
        {
          id: 4,
          offer_course_id: 2,
          name: "Práctica",
          weight: "50.00",
          course_name: "Curso C",
          offer_name: "Grupo 3",
        },
      ],
    });

    expect(student?.meta).toBe("DNI ****5678 · Curso A · Grupo 1");
    expect(evaluation?.meta).toBe("Curso C · Grupo 3 · peso 50%");
    expect([session?.to, student?.to, evaluation?.to]).toMatchObject([
      { query: { course: "3", session: "9" } },
      { query: { course: "1" } },
      { query: { course: "2" } },
    ]);
  });
});
