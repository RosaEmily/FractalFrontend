import { describe, expect, it } from "vitest";
import {
  buildTeacherIndex,
  searchIndex,
} from "@/modules/classroom/components/search/search-index";
import type { GradebookDTO } from "@/modules/classroom/dto/teacher.dto";

const COURSE = "Curso A";
const MASKED = "****5678";

const gradebook = {
  evaluations: [],
  students: [
    {
      enrollment_course_id: 7,
      document_masked: MASKED,
      full_name: "Ana Pérez",
      scores: [],
      accumulated: 0,
      evaluated_weight: 0,
    },
  ],
  totals: { weight_total: 0, weights_ok: true, students: 1 },
} as GradebookDTO;

describe("buscador del docente", () => {
  const index = buildTeacherIndex(
    [],
    [],
    [{ course: COURSE, data: gradebook }],
  );

  it("muestra el DNI enmascarado y no el completo", () => {
    expect(index[0]?.meta).toContain(MASKED);
    expect(JSON.stringify(index)).not.toContain("12345678");
  });

  it("encuentra al alumno por nombre y por el DNI enmascarado", () => {
    expect(searchIndex(index, "ana")).toHaveLength(1);
    expect(searchIndex(index, "5678")).toHaveLength(1);
  });
});
