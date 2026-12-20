import { describe, expect, it } from "vitest";
import { teacherAdapter } from "../src/modules/admin/modules/people/modules/teachers/adapters/teacher.adapter";
import { studentAdapter } from "../src/modules/admin/modules/people/modules/students/adapters/student.adapter";
import type { TeacherDTO } from "../src/modules/admin/modules/people/modules/teachers/dto/teacher.dto";
import type { StudentDTO } from "../src/modules/admin/modules/people/modules/students/dto/student.dto";
import { readFileSync } from "node:fs";

const PUBLIC_ID = "Zm9vYmFyLXRva2VuLWNpZnJhZG8";
const PEOPLE = "src/modules/admin/modules/people/modules";

describe("identificador público de docentes y alumnos", () => {
  it("el adaptador conserva el token y el DNI como dato aparte", () => {
    const teacher = teacherAdapter.one({
      public_id: PUBLIC_ID,
      document_number: "41022310",
      document_type: "DNI",
    } as TeacherDTO);
    const student = studentAdapter.one({
      public_id: PUBLIC_ID,
      document_number: "70000001",
      document_type: "DNI",
    } as StudentDTO);

    expect(teacher.public_id).toBe(PUBLIC_ID);
    expect(teacher.document_number).toBe("41022310");
    expect(student.public_id).toBe(PUBLIC_ID);
    expect(student.documentLabel).toBe("DNI 70000001");
  });

  it.each(["teachers", "students"])(
    "la lista de %s usa public_id como clave de ruta y acciones",
    (module) => {
      const list = readFileSync(`${PEOPLE}/${module}/pages/list.vue`, "utf8");

      expect(list).toContain("identifier: 'public_id'");
      expect(list).not.toContain("identifier: 'document_number'");
    },
  );
});
