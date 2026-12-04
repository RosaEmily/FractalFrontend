import userService from "@/modules/admin/modules/security/modules/users/services/user.service";
import studentService from "@/modules/admin/modules/people/modules/students/services/student.service";
import teacherService from "@/modules/admin/modules/people/modules/teachers/services/teacher.service";
import type { DuplicateFinder } from "./useDuplicateCheck";

type Lister = {
  list: (params?: unknown) => Promise<{
    items: Array<{ full_name?: string; email?: string }>;
  }>;
};

/** Busca con `equals` sobre la columna indicada (mismo formato de filtros que las tablas). */
const findBy =
  (service: Lister, field: string): DuplicateFinder =>
  async (value) => {
    const { items } = await service.list({
      limit: 1,
      page: 1,
      filters: { [field]: { value, matchMode: "equals" } },
    });
    const found = items[0];
    return found ? (found.full_name ?? found.email ?? value) : null;
  };

export const findUserByEmail = findBy(
  userService as unknown as Lister,
  "email",
);
export const findStudentByDocument = findBy(
  studentService as unknown as Lister,
  "document_number",
);
export const findTeacherByDocument = findBy(
  teacherService as unknown as Lister,
  "document_number",
);
